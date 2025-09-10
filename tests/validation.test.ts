import { CircuitValidator } from "../src/services/circuitValidator";
import { Circuit } from "../src/types/circuit";
import { connectDatabase, disconnectDatabase } from "../src/utils/database";
import { Puzzle } from "../src/models/Puzzle";

describe("Circuit Validation", () => {
  beforeAll(async () => {
    await connectDatabase();

    await Puzzle.create({
      id: "test-puzzle",
      title: "Test Puzzle",
      description: "Test description",
      difficulty: "easy",
      maxComponents: 5,
      requiredComponents: ["battery", "led", "resistor", "ground"],
      validationRules: {
        mustHaveLED: true,
        mustHaveBattery: true,
        mustHaveResistor: true,
        noShortCircuits: true,
      },
      points: 10,
    });
  });

  afterAll(async () => {
    await Puzzle.deleteMany({});
    await disconnectDatabase(); // Optional: close DB connection if needed
  });

  it("should validate a correct LED circuit", async () => {
    const circuit: Circuit = {
      puzzleId: "test-puzzle",
      components: [
        {
          id: "bat1",
          type: "battery",
          properties: {
            voltage: 5,
            terminal1: "positive",
            terminal2: "negative",
          },
        },
        {
          id: "res1",
          type: "resistor",
          properties: { ohm: 220, terminal1: "in", terminal2: "out" },
        },
        {
          id: "led1",
          type: "led",
          properties: {
            forwardVoltage: 2,
            terminal1: "anode",
            terminal2: "cathode",
          },
        },
        {
          id: "gnd1",
          type: "ground",
          properties: { terminal1: "terminal" },
        },
      ],
      connections: [
        { from: "bat1:positive", to: "res1:in" },
        { from: "res1:out", to: "led1:anode" },
        { from: "led1:cathode", to: "gnd1:terminal" },
        { from: "bat1:negative", to: "gnd1:terminal" },
      ],
    };

    const validator = new CircuitValidator(circuit);
    const result = await validator.validate();

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("should detect short circuits", async () => {
    const circuit: Circuit = {
      puzzleId: "test-puzzle",
      components: [
        {
          id: "bat1",
          type: "battery",
          properties: {
            voltage: 5,
            terminal1: "positive",
            terminal2: "negative",
          },
        },
        {
          id: "gnd1",
          type: "ground",
          properties: { terminal1: "terminal" },
        },
      ],
      connections: [
        { from: "bat1:positive", to: "gnd1:terminal" },
        { from: "bat1:negative", to: "gnd1:terminal" }, // This creates a short
      ],
    };

    const validator = new CircuitValidator(circuit);
    const result = await validator.validate();

    expect(result.valid).toBe(false);
    expect(
      result.errors.some((err) => err.toLowerCase().includes("short circuit"))
    ).toBe(true);
  });

  it("should detect missing required components", async () => {
    const circuit: Circuit = {
      puzzleId: "test-puzzle",
      components: [
        {
          id: "bat1",
          type: "battery",
          properties: {
            voltage: 5,
            terminal1: "positive",
            terminal2: "negative",
          },
        },
        {
          id: "gnd1",
          type: "ground",
          properties: { terminal1: "terminal" },
        },
      ],
      connections: [
        { from: "bat1:positive", to: "gnd1:terminal" },
        { from: "bat1:negative", to: "gnd1:terminal" },
      ],
    };

    const validator = new CircuitValidator(circuit);
    const result = await validator.validate();

    expect(result.valid).toBe(false);
    expect(
      result.errors.some((err) => err.toLowerCase().includes("missing"))
    ).toBe(true);
  });

  it("should reject circuits exceeding max component count", async () => {
    const components = Array.from({ length: 6 }, (_, i) => ({
      id: `comp${i + 1}`,
      type: "resistor",
      properties: { ohm: 100, terminal1: "t1", terminal2: "t2" },
    }));

    const circuit: Circuit = {
      puzzleId: "test-puzzle",
      components,
      connections: [],
    };

    const validator = new CircuitValidator(circuit);
    const result = await validator.validate();

    expect(result.valid).toBe(false);
    expect(
      result.errors.some((err) =>
        err.toLowerCase().includes("maximum number of components")
      )
    ).toBe(true);
  });
});
