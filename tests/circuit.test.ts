import request from "supertest";
import app from "../src/app";
import { User } from "../src/models/User";
import { Puzzle } from "../src/models/Puzzle";
import { connectDatabase } from "../src/utils/database";
import fs from "fs";
import path from "path";

describe("Circuit Operations", () => {
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    await connectDatabase();

    // Create test user
    const userData = {
      username: "testuser",
      email: "test@example.com",
      password: "password123",
    };

    const authResponse = await request(app)
      .post("/api/v1/auth/register")
      .send(userData);

    authToken = authResponse.body.token;
    userId = authResponse.body.user.id;

    // Create test puzzle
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
    await User.deleteMany({});
    await Puzzle.deleteMany({});
  });

  describe("GET /api/v1/circuits/puzzles", () => {
    it("should get puzzles for authenticated user", async () => {
      const response = await request(app)
        .get("/api/v1/circuits/puzzles")
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.puzzles).toHaveLength(1);
      expect(response.body.puzzles[0].id).toBe("test-puzzle");
    });

    it("should require authentication", async () => {
      const response = await request(app).get("/api/v1/circuits/puzzles");

      expect(response.status).toBe(401);
    });
  });

  describe("POST /api/v1/circuits/upload", () => {
    const createTestCircuitFile = (circuit: any) => {
      const filePath = path.join(__dirname, "test-circuit.json");
      fs.writeFileSync(filePath, JSON.stringify(circuit));
      return filePath;
    };

    afterEach(() => {
      const testFile = path.join(__dirname, "test-circuit.json");
      if (fs.existsSync(testFile)) {
        fs.unlinkSync(testFile);
      }
    });

    it("should upload and validate valid circuit", async () => {
      const validCircuit = {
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

      const filePath = createTestCircuitFile(validCircuit);

      const response = await request(app)
        .post("/api/v1/circuits/upload")
        .set("Authorization", `Bearer ${authToken}`)
        .field("puzzleId", "test-puzzle")
        .attach("circuitFile", filePath);

      expect(response.status).toBe(200);
      expect(response.body.valid).toBe(true);
    });
  });
});
