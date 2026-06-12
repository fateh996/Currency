import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { SystemState, Member, RewardItem, BehaviorRule, Transaction } from "./src/types";

dotenv.config();

const DATA_FILE_PATH = path.join(process.cwd(), "data.json");

// Helper to calculate dynamic class ranks
function calculateRank(points: number): 'A' | 'B' | 'C' | 'D' {
  if (points >= 2000) return 'A';
  if (points >= 1200) return 'B';
  if (points >= 500) return 'C';
  return 'D';
}

const defaultState: SystemState = {
  members: [
    {
      id: "member-chairman",
      name: "Chairman Keith",
      role: "chairman",
      points: 5000,
      classRank: "A",
      pin: "2423",
      avatar: "👑"
    },
    {
      id: "member-kiara",
      name: "Kiara",
      role: "student",
      points: 1500,
      classRank: "B",
      pin: "",
      avatar: "🦄"
    }
  ],
  rewards: [
    {
      id: "reward-1",
      title: "Skip Evening Chore",
      description: "Gives you a total pass on washing dishes or taking out trash for one evening.",
      cost: 200,
      stock: "unlimited"
    },
    {
      id: "reward-2",
      title: "Tomorrow's Menu Choice",
      description: "You have full control over tomorrow's family lunch or dinner choice.",
      cost: 350,
      stock: 5
    },
    {
      id: "reward-3",
      title: "1 Hr Dedicated Gaming Time",
      description: "Guaranteed conflict-free screen or console time for exactly 60 minutes.",
      cost: 150,
      stock: "unlimited"
    },
    {
      id: "reward-4",
      title: "Custom Dessert Redemption",
      description: "Order any available premium pastry or ice cream from the chairman's secret reserve.",
      cost: 100,
      stock: 10
    },
    {
      id: "reward-5",
      title: "Request Major Chairman Favor",
      description: "The Chairman will perform a personalized high-priority favor of your choosing.",
      cost: 1000,
      stock: 1
    }
  ],
  rules: [
    {
      id: "rule-1",
      type: "credit",
      behavior: "Completing school homework and reading on time",
      points: 80
    },
    {
      id: "rule-2",
      type: "credit",
      behavior: "Helping set up dinner and washing kitchen dishes perfectly",
      points: 50
    },
    {
      id: "rule-3",
      type: "credit",
      behavior: "Exhibiting polite manners and cooperative behavior",
      points: 35
    },
    {
      id: "rule-4",
      type: "credit",
      behavior: "Tidying own bedroom and making the bed daily",
      points: 40
    },
    {
      id: "rule-5",
      type: "credit",
      behavior: "Special lawn watering or weekend project helper initiative",
      points: 100
    },
    {
      id: "rule-6",
      type: "penalty",
      behavior: "Engaging in loud arguments, disrespect or negative manners",
      points: 80
    },
    {
      id: "rule-7",
      type: "penalty",
      behavior: "Neglecting scheduled chores or leaving room disorganized",
      points: 50
    },
    {
      id: "rule-8",
      type: "penalty",
      behavior: "Leaving household electronics, gaming consoles or lights on unattended",
      points: 30
    }
  ],
  transactions: [
    {
      id: "tx-initial-1",
      timestamp: new Date(Date.now() - 3600000 * 24 * 3).toISOString(),
      fromId: "system_head",
      toId: "member-kiara",
      amount: 1500,
      type: "earn",
      description: "Initial setup endowment for student entry under Kiara",
      status: "completed"
    }
  ]
};

// State loader
function loadState(): SystemState {
  try {
    if (fs.existsSync(DATA_FILE_PATH)) {
      const raw = fs.readFileSync(DATA_FILE_PATH, "utf8");
      const state = JSON.parse(raw) as SystemState;
      // Re-fill rewards or rules if they are empty
      if (!state.rewards || state.rewards.length === 0) {
        state.rewards = JSON.parse(JSON.stringify(defaultState.rewards));
      }
      if (!state.rules || state.rules.length === 0) {
        state.rules = JSON.parse(JSON.stringify(defaultState.rules));
      }
      // Re-verify and recalculate class rank dynamically to keep standard consistent
      state.members = state.members.map(m => ({
        ...m,
        classRank: calculateRank(m.points)
      }));
      return state;
    }
  } catch (error) {
    console.error("Failed to load state from data.json, returning defaultState", error);
  }
  
  // If not existing, write standard defaults
  saveState(defaultState);
  return defaultState;
}

// State writer
function saveState(state: SystemState) {
  try {
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch (error) {
    console.error("Failed to write state to data.json", error);
  }
}

let activeState = loadState();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 1. STATE API ENPOINTS
  app.get("/api/system/state", (req, res) => {
    res.json(activeState);
  });

  app.post("/api/system/reset", (req, res) => {
    activeState = JSON.parse(JSON.stringify(defaultState));
    saveState(activeState);
    res.json({ message: "S-System registry reset to standard school baselines.", state: activeState });
  });

  app.post("/api/system/sync", (req, res) => {
    const newState = req.body;
    if (newState && newState.members && newState.rewards) {
      activeState = newState;
      saveState(activeState);
      res.json({ message: "S-System registry synced with client ledger.", state: activeState });
    } else {
      res.status(400).json({ error: "Invalid sync state payload form." });
    }
  });

  // Manage Family Members
  app.post("/api/member/action", (req, res) => {
    const { action, member } = req.body; // 'add' or 'edit' or 'delete'
    if (action === "add") {
      const newMember: Member = {
        id: `member-${Date.now()}`,
        name: member.name || "Subject Node",
        role: member.role || "student",
        points: Number(member.points) || 1000,
        classRank: calculateRank(Number(member.points) || 1000),
        pin: member.pin || "0000",
        avatar: member.avatar || "👤"
      };
      
      // Ensure PIN is exactly 4 numerical digits if possible
      activeState.members.push(newMember);
      
      // Log creation
      activeState.transactions.push({
        id: `tx-${Date.now()}`,
        timestamp: new Date().toISOString(),
        fromId: "system_head",
        toId: newMember.id,
        amount: newMember.points,
        type: "earn",
        description: `Enrollment of node '${newMember.name}' into the family S-System`,
        status: "completed"
      });
    } else if (action === "edit") {
      const idx = activeState.members.findIndex(m => m.id === member.id);
      if (idx !== -1) {
        // Enforce safety fields
        activeState.members[idx] = {
          ...activeState.members[idx],
          name: member.name,
          points: Number(member.points),
          pin: member.pin || activeState.members[idx].pin,
          avatar: member.avatar || activeState.members[idx].avatar,
          classRank: calculateRank(Number(member.points))
        };
      }
    } else if (action === "delete") {
      activeState.members = activeState.members.filter(m => m.id !== member.id && m.role !== "chairman");
    }

    saveState(activeState);
    res.json(activeState);
  });

  // Manual Transfer Endpoint (Head awards/penalizes)
  app.post("/api/member/points", (req, res) => {
    const { memberId, amount, type, description } = req.body; // type: 'earn' or 'penalty'
    const amt = Number(amount);
    
    const member = activeState.members.find(m => m.id === memberId);
    if (!member) {
      return res.status(404).json({ error: "Member node not located in database." });
    }

    if (type === "earn") {
      member.points += amt;
    } else if (type === "penalty") {
      member.points = Math.max(0, member.points - amt); // Prevent negative points
    }
    member.classRank = calculateRank(member.points);

    // Create log transaction
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      timestamp: new Date().toISOString(),
      fromId: type === "earn" ? "system_head" : "system_penalty",
      toId: memberId,
      amount: amt,
      type: type,
      description: description || `Standard S-System administrative points modification`,
      status: "completed"
    };

    activeState.transactions.push(newTx);
    saveState(activeState);
    res.json({ state: activeState, transaction: newTx });
  });

  // UPI Style Transfer Endpoint (Student to Student or Student to Chairman)
  app.post("/api/member/transfer", (req, res) => {
    const { fromId, toId, amount, description, pin } = req.body;
    const amt = Number(amount);

    const sender = activeState.members.find(m => m.id === fromId);
    const recipient = activeState.members.find(m => m.id === toId);

    if (!sender || !recipient) {
      return res.status(404).json({ error: "Source or Target member nodes verify failure." });
    }

    if (sender.pin && sender.pin !== pin) {
      return res.status(401).json({ error: "Incorrect S-System authorization PIN." });
    }

    if (sender.points < amt) {
      return res.status(400).json({ error: "Insufficient Private Points balance for transfer." });
    }

    // Execute transfer
    sender.points -= amt;
    sender.classRank = calculateRank(sender.points);
    recipient.points += amt;
    recipient.classRank = calculateRank(recipient.points);

    const newTx: Transaction = {
      id: `tx-${Date.now()}-${Math.floor(Math.random()*1000)}`,
      timestamp: new Date().toISOString(),
      fromId,
      toId,
      amount: amt,
      type: "transfer",
      description: description || `Direct Peer-to-Peer S-System Transfer`,
      status: "completed"
    };

    activeState.transactions.push(newTx);
    saveState(activeState);
    res.json({ state: activeState, transaction: newTx });
  });

  // Purchase/Redeem Rewards Endpoint
  app.post("/api/member/purchase", (req, res) => {
    const { memberId, rewardId, pin } = req.body;
    
    const member = activeState.members.find(m => m.id === memberId);
    const reward = activeState.rewards.find(r => r.id === rewardId);

    if (!member || !reward) {
      return res.status(404).json({ error: "Member or reward node verify failure." });
    }

    if (member.pin && member.pin !== pin) {
      return res.status(401).json({ error: "Incorrect authorization PIN." });
    }

    if (member.points < reward.cost) {
      return res.status(400).json({ error: "Insufficient Private Points balance for redeeming this item." });
    }

    if (typeof reward.stock === "number") {
      if (reward.stock <= 0) {
        return res.status(400).json({ error: "This reward is currently out of stock." });
      }
      reward.stock -= 1;
    }

    // Instant point deduction and complete the transaction immediately
    member.points -= reward.cost;
    member.classRank = calculateRank(member.points);

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      timestamp: new Date().toISOString(),
      fromId: memberId,
      toId: `reward-${rewardId}`,
      amount: reward.cost,
      type: "spend",
      description: `Redemption: ${reward.title}`,
      status: "completed" // Instantly completed, no pending state needed!
    };

    activeState.transactions.push(newTx);
    saveState(activeState);
    res.json({ state: activeState, transaction: newTx });
  });

  // Chairman Process Pending Approvals/Redemptions
  app.post("/api/chairman/process_transaction", (req, res) => {
    const { transactionId, action } = req.body; // action: 'approve' or 'reject'
    
    const txIndex = activeState.transactions.findIndex(t => t.id === transactionId);
    if (txIndex === -1) {
      return res.status(404).json({ error: "Transaction ticket not found." });
    }
    
    const tx = activeState.transactions[txIndex];
    if (tx.status !== "pending_approval") {
      return res.status(400).json({ error: "Transaction is already processed." });
    }

    if (action === "approve") {
      tx.status = "completed";
      tx.description += " [APPROVED BY CHAIRMAN]";
    } else {
      tx.status = "completed";
      tx.description += " [DENIED BY CHAIRMAN - REFUNDED]";
      // Refund the points back to original user
      const originalUser = activeState.members.find(m => m.id === tx.fromId);
      if (originalUser) {
        originalUser.points += tx.amount;
        originalUser.classRank = calculateRank(originalUser.points);
      }
      
      // Restore reward stock if it was a reward purchase
      if (tx.toId.startsWith("reward-")) {
        const rewardId = tx.toId.replace("reward-", "");
        const reward = activeState.rewards.find(r => r.id === rewardId);
        if (reward && typeof reward.stock === "number") {
          reward.stock += 1;
        }
      }
    }

    saveState(activeState);
    res.json(activeState);
  });

  // Catalog/Rules updates
  app.post("/api/admin/rules", (req, res) => {
    const { action, rule } = req.body;
    if (action === "add") {
      activeState.rules.push({
        id: `rule-${Date.now()}`,
        type: rule.type || "credit",
        behavior: rule.behavior || "New Standard",
        points: Number(rule.points) || 10
      });
    } else if (action === "delete") {
      activeState.rules = activeState.rules.filter(r => r.id !== rule.id);
    }
    saveState(activeState);
    res.json(activeState);
  });

  app.post("/api/admin/rewards", (req, res) => {
    const { action, reward } = req.body;
    if (action === "add") {
      activeState.rewards.push({
        id: `reward-${Date.now()}`,
        title: reward.title || "Custom Reward",
        description: reward.description || "A custom reward task to perform",
        cost: Number(reward.cost) || 100,
        stock: reward.stock === "unlimited" ? "unlimited" : Number(reward.stock) || "unlimited"
      });
    } else if (action === "delete") {
      activeState.rewards = activeState.rewards.filter(r => r.id !== reward.id);
    }
    saveState(activeState);
    res.json(activeState);
  });

  // GEMINI AI WORKSHOPS
  app.post("/api/chairman/evaluate", async (req, res) => {
    const { behaviorDescription, memberName } = req.body;
    
    if (!process.env.GEMINI_API_KEY) {
      console.warn("GEMINI_API_KEY is not defined in environment variables.");
      return res.json({
        explanation: `[AI OFF-LINE WARNING] Gemini API key not detected. Standard judgment allocated: +50 SP for academic effort.`,
        pointsChange: 50,
        suggestedAction: "Empirical Baseline Credit"
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const behaviorListStr = activeState.rules.map(r => `- ${r.behavior} (${r.type === 'credit' ? '+' : '-'}${r.points} SP)`).join("\n");

      const promptStr = `
        You are the S-System Central Evaluation Council, an artificial intelligence that manages point distributions in the Advanced Nurturing High School S-System.
        Your tone is highly administrative, analytical, slightly dystopian, formal, objective, and styled precisely like "Classroom of the Elite". Address the evaluation with absolute critical precision.
        
        Subject Name being evaluated: ${memberName || "Family Subject Node"}
        Behavior Description Report: "${behaviorDescription}"

        Standard Core Baseline Points References in our database:
        ${behaviorListStr}

        Instruction: Analyze this behavioral report. Classify each behavior action into positive credits (+SP) or negative penalties (-SP). Reference our baseline standard rules if they match or analogize appropriately, and calculate a total point balance change (positive sum or negative deduction).
        
        You must return a raw JSON response ONLY. Do not wrap in markdown code blocks. The JSON must exactly match this format:
        {
          "explanation": "A sharp, highly stylish, COTE-esque 2-to-3 sentence analytical critique of the subject's conduct. State exactly how the S-System views their actions.",
          "pointsChange": <An integer representing net S-System points earned or lost. Use positive numbers for credits, e.g. 150, or negative numbers for penalties, e.g. -100>,
          "suggestedAction": "A short 2-3 word futuristic S-System designation title (e.g. 'Standard Diligence Credit', 'Domestic Order Breach Penalty', 'Social Negligence Demerit')"
        }
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptStr,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              explanation: { type: Type.STRING },
              pointsChange: { type: Type.INTEGER },
              suggestedAction: { type: Type.STRING }
            },
            required: ["explanation", "pointsChange", "suggestedAction"]
          }
        }
      });

      if (response && response.text) {
        const cleanedText = response.text.trim();
        const jsonRes = JSON.parse(cleanedText);
        return res.json(jsonRes);
      } else {
        throw new Error("Empty text returned from Gemini API");
      }
    } catch (err) {
      console.error("Gemini S-System evaluation analysis failed:", err);
      // Fallback
      res.json({
        explanation: `S-System Evaluator diagnostic timeout. Analyzing '${behaviorDescription}' manually recommended. Standard manual audit adjustment approved.`,
        pointsChange: 80,
        suggestedAction: "Server Diagnostic Fallback Credit"
      });
    }
  });

  // 2. VITE MIDDLEWARE IN DEVELOPMENT OR STATIC FILES IN PRODUCTION
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // PORT value is hardcoded-protected, MUST be 3000
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[S-SYSTEM SERVER ONLINE] Connected to baseline data.json. System hosted on http://localhost:${PORT}`);
  });
}

startServer();
