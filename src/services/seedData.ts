import { connectDatabase } from "../utils/database";
import { Puzzle } from "../models/Puzzle";

const seedPuzzles = async () => {
  const puzzles = [
    {
      id: "puzzle-001",
      title: "Basic LED Circuit",
      description:
        "Light up an LED using a battery. Remember to include a resistor to protect the LED!",
      difficulty: "easy" as const,
      maxComponents: 4,
      requiredComponents: ["battery", "led", "resistor", "ground"],
      validationRules: {
        mustHaveLED: true,
        mustHaveBattery: true,
        mustHaveResistor: true,
        noShortCircuits: true,
        specificRules: ["LED must be in series with resistor"],
      },
      points: 10,
    },
    {
      id: "puzzle-002",
      title: "Parallel LEDs",
      description:
        "Create a circuit with two LEDs connected in parallel, each with its own current-limiting resistor.",
      difficulty: "medium" as const,
      maxComponents: 6,
      requiredComponents: ["battery", "led", "resistor", "ground"],
      validationRules: {
        mustHaveLED: true,
        mustHaveBattery: true,
        mustHaveResistor: true,
        noShortCircuits: true,
        specificRules: ["Two LEDs in parallel", "Each LED needs resistor"],
      },
      points: 20,
    },
    {
      id: "puzzle-003",
      title: "Series Circuit",
      description:
        "Build a series circuit with an LED and resistor. Understand voltage division!",
      difficulty: "easy" as const,
      maxComponents: 4,
      requiredComponents: ["battery", "led", "resistor", "ground"],
      validationRules: {
        mustHaveLED: true,
        mustHaveBattery: true,
        mustHaveResistor: true,
        noShortCircuits: true,
      },
      points: 15,
    },
    {
      id: "puzzle-004",
      title: "Current Limiter",
      description:
        "Design a circuit that safely powers an LED from a 9V battery using appropriate resistance.",
      difficulty: "medium" as const,
      maxComponents: 5,
      requiredComponents: ["battery", "led", "resistor", "ground"],
      validationRules: {
        mustHaveLED: true,
        mustHaveBattery: true,
        mustHaveResistor: true,
        noShortCircuits: true,
        specificRules: ["Resistor value must be appropriate for 9V"],
      },
      points: 25,
    },
    {
      id: "puzzle-005",
      title: "Complex Circuit",
      description:
        "Advanced challenge: Create a circuit with multiple components and paths.",
      difficulty: "hard" as const,
      maxComponents: 8,
      requiredComponents: ["battery", "led", "resistor", "ground"],
      validationRules: {
        mustHaveLED: true,
        mustHaveBattery: true,
        mustHaveResistor: true,
        noShortCircuits: true,
        specificRules: ["Multiple current paths", "Efficient design"],
      },
      points: 50,
    },
  ];

  try {
    await connectDatabase();

    // Clear existing puzzles
    await Puzzle.deleteMany({});

    // Insert new puzzles
    await Puzzle.insertMany(puzzles);

    console.log("✅ Puzzles seeded successfully");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding puzzles:", error);
    process.exit(1);
  }
};

// Run if called directly
if (require.main === module) {
  seedPuzzles();
}

export { seedPuzzles };
