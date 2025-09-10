import {
  Circuit,
  Component,
  Connection,
  ValidationResult,
} from "../types/circuit";
import { Puzzle } from "../models/Puzzle";

export class CircuitValidator {
  private circuit: Circuit;
  private components: Map<string, Component>;
  private connections: Connection[];

  constructor(circuit: Circuit) {
    this.circuit = circuit;
    this.components = new Map();
    this.connections = circuit.connections;

    // Build component map
    circuit.components.forEach((comp) => {
      this.components.set(comp.id, comp);
    });
  }

  async validate(): Promise<ValidationResult> {
    const errors: string[] = [];

    // Get puzzle rules
    const puzzle = await Puzzle.findOne({ id: this.circuit.puzzleId });
    if (!puzzle) {
      return { valid: false, errors: ["Invalid puzzle ID"] };
    }

    // Basic validations
    errors.push(...this.validateComponents());
    errors.push(...this.validateConnections());

    // Circuit analysis
    errors.push(...this.checkShortCircuits());
    errors.push(...this.checkPowerToLED());

    // Puzzle-specific rules
    errors.push(...(await this.validatePuzzleRules(puzzle)));

    const valid = errors.length === 0;
    return {
      valid,
      errors,
      message: valid ? "Circuit solved successfully!" : undefined,
    };
  }

  private validateComponents(): string[] {
    const errors: string[] = [];
    const componentCounts = new Map<string, number>();

    this.circuit.components.forEach((comp) => {
      const count = componentCounts.get(comp.type) || 0;
      componentCounts.set(comp.type, count + 1);

      // Validate component properties
      switch (comp.type) {
        case "battery":
          if (
            !comp.properties.voltage ||
            typeof comp.properties.voltage !== "number"
          ) {
            errors.push(`Battery ${comp.id} missing voltage property`);
          }
          break;
        case "resistor":
          if (!comp.properties.ohm || typeof comp.properties.ohm !== "number") {
            errors.push(`Resistor ${comp.id} missing ohm property`);
          }
          break;
        case "led":
          if (
            !comp.properties.forwardVoltage ||
            typeof comp.properties.forwardVoltage !== "number"
          ) {
            errors.push(`LED ${comp.id} missing forwardVoltage property`);
          }
          break;
      }
    });

    return errors;
  }

  private validateConnections(): string[] {
    const errors: string[] = [];

    this.connections.forEach((conn) => {
      const [fromCompId, fromTerminal] = conn.from.split(":");
      const [toCompId, toTerminal] = conn.to.split(":");

      if (!this.components.has(fromCompId)) {
        errors.push(
          `Connection references non-existent component: ${fromCompId}`
        );
      }
      if (!this.components.has(toCompId)) {
        errors.push(
          `Connection references non-existent component: ${toCompId}`
        );
      }

      // Validate terminal names
      const fromComp = this.components.get(fromCompId);
      const toComp = this.components.get(toCompId);

      if (fromComp) {
        const validTerminals = this.getValidTerminals(fromComp.type);
        if (!validTerminals.includes(fromTerminal)) {
          errors.push(
            `Invalid terminal ${fromTerminal} for ${fromComp.type} ${fromCompId}`
          );
        }
      }

      if (toComp) {
        const validTerminals = this.getValidTerminals(toComp.type);
        if (!validTerminals.includes(toTerminal)) {
          errors.push(
            `Invalid terminal ${toTerminal} for ${toComp.type} ${toCompId}`
          );
        }
      }
    });

    return errors;
  }

  private getValidTerminals(componentType: string): string[] {
    switch (componentType) {
      case "battery":
        return ["positive", "negative"];
      case "led":
        return ["anode", "cathode"];
      case "resistor":
        return ["in", "out"];
      case "ground":
        return ["terminal"];
      default:
        return [];
    }
  }

  private checkShortCircuits(): string[] {
    const errors: string[] = [];

    // Build adjacency graph
    const graph = this.buildGraph();

    // Find battery positive terminals
    const batteryPositives: string[] = [];
    this.components.forEach((comp, id) => {
      if (comp.type === "battery") {
        batteryPositives.push(`${id}:positive`);
      }
    });

    // Find ground terminals
    const grounds: string[] = [];
    this.components.forEach((comp, id) => {
      if (comp.type === "ground") {
        grounds.push(`${id}:terminal`);
      }
    });

    // Check for direct paths from battery positive to ground without load
    batteryPositives.forEach((batteryPos) => {
      grounds.forEach((ground) => {
        const path = this.findPath(graph, batteryPos, ground);
        if (path && this.isDirectPath(path)) {
          errors.push(
            "Short circuit detected: Direct path from battery to ground without load"
          );
        }
      });
    });

    return errors;
  }

  private checkPowerToLED(): string[] {
    const errors: string[] = [];
    const graph = this.buildGraph();

    // Find all LEDs
    const leds: string[] = [];
    this.components.forEach((comp, id) => {
      if (comp.type === "led") {
        leds.push(id);
      }
    });

    if (leds.length === 0) {
      return errors;
    }

    // Find battery positive
    let batteryPositive: string | null = null;
    this.components.forEach((comp, id) => {
      if (comp.type === "battery") {
        batteryPositive = `${id}:positive`;
      }
    });

    if (!batteryPositive) {
      errors.push("No battery found in circuit");
      return errors;
    }

    // Check each LED
    leds.forEach((ledId) => {
      const ledAnode = `${ledId}:anode`;
      const ledCathode = `${ledId}:cathode`;

      // Check path from battery positive to LED anode
      const pathToPower = this.findPath(graph, batteryPositive!, ledAnode);
      if (!pathToPower) {
        errors.push(`LED ${ledId} has no power connection`);
        return;
      }

      // Check path from LED cathode to ground
      let groundConnection = false;
      this.components.forEach((comp, id) => {
        if (comp.type === "ground") {
          const groundTerminal = `${id}:terminal`;
          const pathToGround = this.findPath(graph, ledCathode, groundTerminal);
          if (pathToGround) {
            groundConnection = true;
          }
        }
      });

      if (!groundConnection) {
        errors.push(`LED ${ledId} has no ground connection`);
      }
    });

    return errors;
  }

  private buildGraph(): Map<string, string[]> {
    const graph = new Map<string, string[]>();

    this.connections.forEach((conn) => {
      if (!graph.has(conn.from)) {
        graph.set(conn.from, []);
      }
      if (!graph.has(conn.to)) {
        graph.set(conn.to, []);
      }

      graph.get(conn.from)!.push(conn.to);
      graph.get(conn.to)!.push(conn.from);
    });

    return graph;
  }

  private findPath(
    graph: Map<string, string[]>,
    start: string,
    end: string
  ): string[] | null {
    const visited = new Set<string>();
    const queue: string[][] = [[start]];

    while (queue.length > 0) {
      const path = queue.shift()!;
      const node = path[path.length - 1];

      if (node === end) {
        return path;
      }

      if (visited.has(node)) {
        continue;
      }

      visited.add(node);
      const neighbors = graph.get(node) || [];

      neighbors.forEach((neighbor) => {
        if (!visited.has(neighbor)) {
          queue.push([...path, neighbor]);
        }
      });
    }

    return null;
  }

  private isDirectPath(path: string[]): boolean {
    // A direct path has no load components (resistor/LED) between battery and ground
    for (let i = 1; i < path.length - 1; i++) {
      const [compId] = path[i].split(":");
      const comp = this.components.get(compId);
      if (comp && (comp.type === "resistor" || comp.type === "led")) {
        return false;
      }
    }
    return true;
  }

  private async validatePuzzleRules(puzzle: any): Promise<string[]> {
    const errors: string[] = [];
    const rules = puzzle.validationRules;

    if (rules.mustHaveLED) {
      const hasLED = this.circuit.components.some(
        (comp) => comp.type === "led"
      );
      if (!hasLED) {
        errors.push("Circuit must include an LED");
      }
    }

    if (rules.mustHaveBattery) {
      const hasBattery = this.circuit.components.some(
        (comp) => comp.type === "battery"
      );
      if (!hasBattery) {
        errors.push("Circuit must include a battery");
      }
    }

    if (rules.mustHaveResistor) {
      const hasResistor = this.circuit.components.some(
        (comp) => comp.type === "resistor"
      );
      if (!hasResistor) {
        errors.push("Circuit must include a resistor");
      }
    }

    return errors;
  }
}
