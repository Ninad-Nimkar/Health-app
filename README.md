# 🍳 AI Survival Kitchen

> **“I’m hungry → tell me what to cook with what I have.”**

AI Survival Kitchen is a smart cooking assistant built for students and individuals living away from home. It helps you create simple, practical meals using the ingredients you already have — no planning, no stress.

---

## 🚀 Features

### 🧠 AI Recipe Generation

* Powered by **Google Gemini**
* Generates recipes based on available ingredients
* Adapts to real-life constraints (limited kitchen, time, effort)

---

### 📸 Ingredient Detection (Vision)

* Upload an image of your ingredients
* Uses **Gemini Vision** to detect items
* Editable ingredient list for accuracy

---

### ⚡ Cooking Modes

Choose how you want to cook:

* 😴 **Lazy** → minimal effort, quick survival meals
* ⚡ **Quick** → fast recipes under ~15 minutes
* 💪 **Cook** → better, more complete meals

---

### 🧂 Smart Substitutions

* Missing an ingredient?
* Get simple alternatives (e.g., butter → oil)

---

### 🥗 Food Categories

Recipes are classified into:

* 🟢 Healthy
* 🟡 Balanced
* 🔴 Indulgent

---

### 🎨 Clean Minimal UI

* Built using **Stitch MCP**
* Mobile-first, fast, and distraction-free
* Card-based layout for easy navigation

---

## 🧠 Tech Stack

* **AI / LLM**: Google Gemini (via API)
* **Vision**: Gemini Vision (ingredient detection)
* **UI Generation**: Stitch MCP
* **Backend**: Node.js / Python (simple API layer)
* **Deployment (optional)**: Google Cloud Run
* **Future Scope**: Database for saving recipes

---

## ⚙️ How It Works

1. User uploads image or enters ingredients
2. Ingredients are processed (Gemini Vision or text input)
3. Backend sends structured prompt to Gemini
4. Gemini returns clean JSON recipes
5. UI (Stitch) renders recipes in cards

---

## 📦 Project Structure (Example)

```
/backend
  ├── index.js        # API endpoint (/generate)
  ├── gemini.js       # Gemini integration
  └── prompt.txt      # Main prompt

/frontend
  └── UI (Stitch-based components)
```

---

## 🔌 API Endpoint

### `POST /generate`

#### Request:

```json
{
  "ingredients": ["eggs", "bread"],
  "mode": "Lazy",
  "diet": "Veg"
}
```

#### Response:

```json
{
  "recipes": [
    {
      "name": "Egg Toast",
      "category": "Balanced",
      "time_minutes": 10
    }
  ]
}
```

---

## 🛠️ Setup Instructions

### 1. Clone the repo

```bash
git clone https://github.com/your-repo/ai-survival-kitchen.git
cd ai-survival-kitchen
```

---

### 2. Install dependencies

```bash
npm install
```

---

### 3. Add Gemini API Key

Create `.env` file:

```env
GEMINI_API_KEY=your_api_key_here
```

---

### 4. Run the backend

```bash
node index.js
```

---

### 5. (Optional) Deploy to Cloud

* Use **Google Cloud Run**
* Enable **Vertex AI API**
* Set up authentication

---

## 🎯 Problem We Solve

People living away from home often:

* Don’t know what to cook
* Have limited ingredients
* Lack time or motivation

This app removes decision fatigue and helps users cook instantly.

---

## 🔥 Future Improvements

* 🗂 Save previously generated recipes (database)
* 🎙 Voice-based interaction
* 🛒 Grocery recommendations
* 📊 Eating insights

---

## 🏆 Hackathon Focus

This project emphasizes:

* Real-world usability
* Clean AI integration
* Structured outputs (JSON-first design)
* Fast, minimal UI

---

## 🎤 Pitch

> “We built an AI-powered survival kitchen that helps students cook real meals using whatever they have — powered by Gemini and rendered with Stitch.”

---

## 👨‍💻 Author

Built during a hackathon by passionate developers solving real-world problems 🚀


