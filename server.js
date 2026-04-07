import express from 'express';
import { GoogleGenAI } from '@google/genai';
import multer from 'multer';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Multer setup for image uploads
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    cb(null, allowed.includes(file.mimetype));
  }
});

// ─── API: Detect ingredients from image ───
app.post('/api/detect-ingredients', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' });
    }

    const imageData = fs.readFileSync(req.file.path);
    const base64Image = imageData.toString('base64');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: req.file.mimetype,
                data: base64Image
              }
            },
            {
              text: `You are a kitchen ingredient detector. Look at this image and identify all food ingredients visible.

Return ONLY a valid JSON array of ingredient names (lowercase, simple names).
Example: ["eggs", "tomatoes", "onion", "rice", "butter"]

Rules:
- Only include clearly visible food ingredients
- Use simple, common names
- No brand names
- No quantities
- If no food ingredients are visible, return an empty array []

Return ONLY the JSON array, nothing else.`
            }
          ]
        }
      ]
    });

    const text = response.text.trim();
    // Parse the JSON array from the response
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    const ingredients = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({ ingredients });
  } catch (error) {
    console.error('Ingredient detection error:', error);
    // Clean up file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Failed to detect ingredients. Please try again.' });
  }
});

// ─── API: Generate recipes ───
app.post('/api/generate-recipes', async (req, res) => {
  try {
    const { ingredients, mode, diet } = req.body;

    if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
      return res.status(400).json({ error: 'Please provide at least one ingredient' });
    }

    const modeInstructions = {
      lazy: 'LAZY MODE: Maximum 4 steps. Minimal effort, minimal utensils. Think microwave meals, one-pot wonders, no-cook options.',
      quick: 'QUICK MODE: Must be under 15 minutes total. Fast and efficient cooking.',
      cook: 'COOK MODE: More detailed, better quality. Can have more steps and take more time. Still beginner-friendly.'
    };

    const dietFilter = diet === 'veg'
      ? 'STRICTLY VEGETARIAN. No meat, no fish, no eggs unless they are in the ingredient list.'
      : 'Non-vegetarian ingredients are allowed.';

    const prompt = `You are CookMate, an AI cooking assistant for students living away from home.

INGREDIENTS AVAILABLE: ${ingredients.join(', ')}

MODE: ${modeInstructions[mode] || modeInstructions.quick}

DIET: ${dietFilter}

RULES:
1. Use ONLY the provided ingredients as the base. If something essential is missing, list it under "missing_ingredients" and provide a simple substitute.
2. Keep recipes beginner-friendly, low-cost, suitable for limited kitchen setups.
3. Avoid complex or rare ingredients.
4. Generate EXACTLY 3 distinct recipes.
5. Categorize each as: "Healthy", "Balanced", or "Indulgent"
6. Each recipe must be realistic and practical.

Return ONLY valid JSON in this exact format:
{
  "recipes": [
    {
      "id": "unique-short-id",
      "name": "Recipe Name",
      "category": "Healthy | Balanced | Indulgent",
      "time_minutes": 10,
      "difficulty": "Easy | Medium",
      "ingredients_used": ["ingredient1", "ingredient2"],
      "missing_ingredients": ["ingredientX"],
      "substitutions": {
        "ingredientX": "simple substitute"
      },
      "steps": ["Step 1 description", "Step 2 description"],
      "why_this_recipe": "Short 1-line explanation"
    }
  ]
}

Return ONLY the JSON. No markdown, no extra text.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text.trim();
    // Extract JSON from response (handle potential markdown wrapping)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from AI');
    }

    const data = JSON.parse(jsonMatch[0]);
    res.json(data);
  } catch (error) {
    console.error('Recipe generation error:', error);
    res.status(500).json({ error: 'Failed to generate recipes. Please try again.' });
  }
});

// Serve the app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🍳 CookMate server running at http://localhost:${PORT}`);
});
