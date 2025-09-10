import axios from "axios";

export class AIService {
  private apiUrl: string;
  private model: string;

  constructor() {
    this.apiUrl =
      process.env.OLLAMA_API_URL || "http://localhost:11434/api/generate";
    this.model = process.env.OLLAMA_MODEL || "llama2";
  }

  async generateHint(puzzleId: string, errors: string[]): Promise<string> {
    try {
      const prompt = this.buildPrompt(puzzleId, errors);

      const response = await axios.post(
        this.apiUrl,
        {
          model: this.model,
          prompt: prompt,
          stream: false,
          options: {
            temperature: 0.7,
            max_tokens: 150,
          },
        },
        {
          timeout: 10000,
        }
      );

      return (
        response.data.response ||
        "Try checking your connections and component values."
      );
    } catch (error) {
      console.error("AI Service error:", error);
      return this.getFallbackHint(errors);
    }
  }

  private buildPrompt(puzzleId: string, errors: string[]): string {
    return `You are helping someone solve an electrical circuit puzzle (${puzzleId}). 
    They have these errors: ${errors.join(", ")}.
    
    Give a helpful hint without revealing the complete solution. Focus on the most critical error.
    Keep the response under 100 words and be encouraging.
    
    Hint:`;
  }

  private getFallbackHint(errors: string[]): string {
    if (errors.some((err) => err.includes("short circuit"))) {
      return "Check that you have a load (like an LED or resistor) between your power source and ground.";
    }
    if (errors.some((err) => err.includes("no power"))) {
      return "Make sure your LED's anode is connected to the positive terminal through a path.";
    }
    if (errors.some((err) => err.includes("ground"))) {
      return "Remember to connect the negative side of your circuit to ground.";
    }
    return "Double-check your connections and make sure all components are properly connected.";
  }
}
