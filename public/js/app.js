/* ═══════════════════════════════════════════════════
   CookMate — Application Logic
   SPA with hash-based routing & Gemini API integration
   ═══════════════════════════════════════════════════ */

// ── State ──
const state = {
  ingredients: [],
  mode: 'quick',
  diet: 'veg',
  recipes: [],
  selectedRecipe: null,
  imageFile: null
};

// ── DOM Elements ──
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// Screens
const screens = {
  home: $('#screen-home'),
  review: $('#screen-review'),
  recipes: $('#screen-recipes'),
  detail: $('#screen-detail')
};

// Loading
const loadingOverlay = $('#loading-overlay');
const loadingText = $('#loading-text');

// ═══════════════════════════════════
// ROUTER
// ═══════════════════════════════════

function navigateTo(screenName, direction = 'forward') {
  Object.values(screens).forEach(s => s.classList.remove('active', 'slide-back'));
  const target = screens[screenName];
  if (target) {
    target.classList.add('active');
    if (direction === 'back') {
      target.classList.add('slide-back');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

// ── Back buttons ──
$$('.back-btn[data-navigate]').forEach(btn => {
  btn.addEventListener('click', () => {
    navigateTo(btn.dataset.navigate, 'back');
  });
});

// ═══════════════════════════════════
// HOME SCREEN
// ═══════════════════════════════════

// ── Image Upload ──
const uploadArea = $('#upload-area');
const imageInput = $('#image-input');
const imagePreviewContainer = $('#image-preview-container');
const imagePreview = $('#image-preview');
const removeImageBtn = $('#remove-image-btn');

uploadArea.addEventListener('click', () => imageInput.click());

uploadArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
  uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    handleImageSelect(file);
  }
});

imageInput.addEventListener('change', (e) => {
  if (e.target.files[0]) {
    handleImageSelect(e.target.files[0]);
  }
});

function handleImageSelect(file) {
  state.imageFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    imagePreview.src = e.target.result;
    imagePreviewContainer.style.display = 'block';
    uploadArea.style.display = 'none';
  };
  reader.readAsDataURL(file);
}

removeImageBtn.addEventListener('click', () => {
  state.imageFile = null;
  imageInput.value = '';
  imagePreviewContainer.style.display = 'none';
  uploadArea.style.display = 'block';
});

// ── Mode Selector ──
$$('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.mode = btn.dataset.mode;
  });
});

// ── Diet Toggle ──
$$('.toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.diet = btn.dataset.diet;
  });
});

// ── Find Recipes Button ──
$('#find-recipes-btn').addEventListener('click', async () => {
  const textInput = $('#ingredient-input').value.trim();
  
  // Collect ingredients from both image and text
  let ingredients = [];

  // If there's an image, detect ingredients from it
  if (state.imageFile) {
    showLoading('Detecting ingredients from your photo...');
    try {
      const formData = new FormData();
      formData.append('image', state.imageFile);
      
      const response = await fetch('/api/detect-ingredients', {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      ingredients = data.ingredients || [];
    } catch (error) {
      hideLoading();
      showError('Could not detect ingredients from the image. Try typing them instead.');
      return;
    }
    hideLoading();
  }

  // Add text-input ingredients
  if (textInput) {
    const textIngredients = textInput
      .split(/[,;\n]+/)
      .map(i => i.trim().toLowerCase())
      .filter(i => i.length > 0);
    ingredients = [...new Set([...ingredients, ...textIngredients])];
  }

  if (ingredients.length === 0) {
    showError('Please add some ingredients — snap a photo or type them in!');
    return;
  }

  state.ingredients = ingredients;
  renderChips();
  navigateTo('review');
});

// ═══════════════════════════════════
// REVIEW SCREEN
// ═══════════════════════════════════

function renderChips() {
  const container = $('#chips-container');
  container.innerHTML = '';
  
  state.ingredients.forEach((ingredient, index) => {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.innerHTML = `
      <span>${capitalize(ingredient)}</span>
      <button class="chip-remove" data-index="${index}" aria-label="Remove ${ingredient}">×</button>
    `;
    container.appendChild(chip);
  });

  // Bind remove buttons
  container.querySelectorAll('.chip-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      state.ingredients.splice(parseInt(btn.dataset.index), 1);
      renderChips();
    });
  });

  // Update count
  $('#ingredient-count').textContent = `${state.ingredients.length} ingredient${state.ingredients.length !== 1 ? 's' : ''} found`;
}

// ── Add ingredient ──
const addIngredientInput = $('#add-ingredient-input');
const addIngredientBtn = $('#add-ingredient-btn');

function addIngredient() {
  const val = addIngredientInput.value.trim().toLowerCase();
  if (val && !state.ingredients.includes(val)) {
    state.ingredients.push(val);
    renderChips();
    addIngredientInput.value = '';
    addIngredientInput.focus();
  }
}

addIngredientBtn.addEventListener('click', addIngredient);
addIngredientInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addIngredient();
});

// ── Generate Recipes ──
$('#generate-recipes-btn').addEventListener('click', async () => {
  if (state.ingredients.length === 0) {
    showError('Add at least one ingredient to generate recipes.');
    return;
  }

  showLoading('Cooking up recipes for you...');

  try {
    const response = await fetch('/api/generate-recipes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ingredients: state.ingredients,
        mode: state.mode,
        diet: state.diet
      })
    });

    const data = await response.json();
    if (data.error) throw new Error(data.error);

    state.recipes = data.recipes || [];
    renderRecipeList();
    hideLoading();
    navigateTo('recipes');
  } catch (error) {
    hideLoading();
    showError('Something went wrong generating recipes. Please try again.');
    console.error(error);
  }
});

// ═══════════════════════════════════
// RECIPE LIST SCREEN
// ═══════════════════════════════════

function renderRecipeList() {
  const container = $('#recipe-list');
  container.innerHTML = '';

  $('#recipe-count').textContent = `Found ${state.recipes.length} recipe${state.recipes.length !== 1 ? 's' : ''} for you`;

  state.recipes.forEach((recipe, index) => {
    const card = document.createElement('div');
    card.className = 'recipe-card';
    card.dataset.category = recipe.category;
    
    const badgeClass = recipe.category === 'Healthy' ? 'badge-healthy'
      : recipe.category === 'Balanced' ? 'badge-balanced'
      : 'badge-indulgent';

    card.innerHTML = `
      <div class="recipe-card-top">
        <div class="recipe-name">${recipe.name}</div>
        <div class="recipe-arrow">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M9 5L16 12L9 19" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>
      <div class="recipe-meta">
        <span class="category-badge ${badgeClass}">${recipe.category}</span>
        <span class="recipe-time">⏱ ${recipe.time_minutes} min</span>
        <span class="recipe-time">📊 ${recipe.difficulty}</span>
      </div>
      <p class="recipe-desc">${recipe.why_this_recipe}</p>
    `;

    card.addEventListener('click', () => {
      state.selectedRecipe = recipe;
      renderRecipeDetail();
      navigateTo('detail');
    });

    container.appendChild(card);
  });
}

// ═══════════════════════════════════
// RECIPE DETAIL SCREEN
// ═══════════════════════════════════

function renderRecipeDetail() {
  const recipe = state.selectedRecipe;
  if (!recipe) return;

  $('#detail-title').textContent = recipe.name;

  const badgeClass = recipe.category === 'Healthy' ? 'badge-healthy'
    : recipe.category === 'Balanced' ? 'badge-balanced'
    : 'badge-indulgent';

  let html = `
    <div class="detail-hero">
      <div class="detail-name">${recipe.name}</div>
      <div class="detail-meta">
        <span class="category-badge ${badgeClass}">${recipe.category}</span>
        <span class="meta-pill">⏱ ${recipe.time_minutes} min</span>
        <span class="meta-pill">📊 ${recipe.difficulty}</span>
      </div>
      <div class="detail-why">"${recipe.why_this_recipe}"</div>
    </div>
  `;

  // Ingredients used
  html += `
    <div class="detail-section">
      <div class="detail-section-title">Ingredients Used</div>
  `;
  recipe.ingredients_used.forEach(ing => {
    html += `
      <div class="ingredient-item">
        <div class="ingredient-check available">✓</div>
        <span class="ingredient-text">${capitalize(ing)}</span>
      </div>
    `;
  });
  html += `</div>`;

  // Missing ingredients
  if (recipe.missing_ingredients && recipe.missing_ingredients.length > 0) {
    html += `
      <div class="detail-section">
        <div class="detail-section-title">Missing Ingredients</div>
    `;
    recipe.missing_ingredients.forEach(ing => {
      html += `
        <div class="ingredient-item">
          <div class="ingredient-check missing">!</div>
          <span class="ingredient-text missing-text">${capitalize(ing)}</span>
        </div>
      `;
    });
    html += `</div>`;
  }

  // Substitutions
  if (recipe.substitutions && Object.keys(recipe.substitutions).length > 0) {
    html += `
      <div class="detail-section">
        <div class="detail-section-title">Substitutions</div>
    `;
    for (const [from, to] of Object.entries(recipe.substitutions)) {
      html += `
        <div class="substitution-card">
          <span class="sub-from">${capitalize(from)}</span>
          <span class="sub-arrow">→</span>
          <span class="sub-to">${to}</span>
        </div>
      `;
    }
    html += `</div>`;
  }

  // Steps
  html += `
    <div class="detail-section">
      <div class="detail-section-title">Instructions</div>
  `;
  recipe.steps.forEach((step, i) => {
    html += `
      <div class="step-item">
        <div class="step-number">${i + 1}</div>
        <div class="step-text">${step}</div>
      </div>
    `;
  });
  html += `</div>`;

  // Start over button
  html += `
    <button class="cta-btn" onclick="navigateTo('home', 'back')" style="margin-top: 16px;">
      <span class="cta-text">Cook Something Else</span>
      <span class="cta-icon">🔄</span>
    </button>
  `;

  $('#detail-content').innerHTML = html;
}

// ═══════════════════════════════════
// UTILITIES
// ═══════════════════════════════════

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function showLoading(text) {
  loadingText.textContent = text;
  loadingOverlay.style.display = 'flex';
}

function hideLoading() {
  loadingOverlay.style.display = 'none';
}

function showError(message) {
  // Create a toast notification
  const toast = document.createElement('div');
  toast.style.cssText = `
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%) translateY(100px);
    max-width: 360px;
    width: calc(100% - 48px);
    padding: 16px 24px;
    background: #312e29;
    color: #fcf5ed;
    border-radius: 16px;
    font-family: Inter, sans-serif;
    font-size: 0.9rem;
    text-align: center;
    z-index: 200;
    box-shadow: 0 8px 32px rgba(0,0,0,0.2);
    transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  `;
  toast.textContent = message;
  document.body.appendChild(toast);

  // Animate in
  requestAnimationFrame(() => {
    toast.style.transform = 'translateX(-50%) translateY(0)';
  });

  // Auto-remove
  setTimeout(() => {
    toast.style.transform = 'translateX(-50%) translateY(100px)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ── Allow ingredient input to submit on Enter (home screen) ──
$('#ingredient-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    $('#find-recipes-btn').click();
  }
});

// Make navigateTo available globally (for the "Cook Something Else" button)
window.navigateTo = navigateTo;
