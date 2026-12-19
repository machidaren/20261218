
// =========================
// POKEMON COLLECTION
// MAIN SCRIPT
// =========================

// =========================
// 基本設定
// =========================

const API_URL = "https://pokeapi.co/api/v2";

const POKEMON_PER_PAGE = 10;

let currentPage = 1;
let currentPokemonList = [];
let currentDetailPokemon = null;
let isShiny = false;
let isFavoriteFilter = false;
let selectedTypes = new Set();
let isSearching = false;
let searchResults = [];
let pokemonCache = new Map();
let speciesIndex = null;

// =========================
// HTML要素
// =========================

const pokemonList = document.getElementById("pokemon-list");
const searchInput = document.getElementById("search-input");

const pageNumber = document.getElementById("page-number");
const prevButton = document.getElementById("prev-button");
const nextButton = document.getElementById("next-button");

const themeButton = document.getElementById("theme-button");
const favoriteFilterButton = document.getElementById("favorite-filter");
const typeFilterButtons = document.querySelectorAll(".type-filter-button");
const clearTypeFilterButton = document.getElementById("clear-type-filter");

const detailDialog = document.getElementById("detail-dialog");
const closeDetailButton = document.getElementById("close-detail");

const detailName = document.getElementById("detail-name");
const detailNumber = document.getElementById("detail-number");
const detailImage = document.getElementById("detail-image");
const detailTypes = document.getElementById("detail-types");
const detailStats = document.getElementById("detail-stats");

const detailHeight = document.getElementById("detail-height");
const detailWeight = document.getElementById("detail-weight");
const detailAbilities = document.getElementById("detail-abilities");

const shinyButton = document.getElementById("shiny-button");
const detailFavoriteButton = document.getElementById("detail-favorite");

const dailyPokemonArea = document.getElementById("daily-pokemon");
const dailyPokemonButton = document.getElementById("daily-pokemon-button");

// =========================
// 日本語変換データ
// =========================

const typeNames = {
  normal: "ノーマル",
  fire: "ほのお",
  water: "みず",
  electric: "でんき",
  grass: "くさ",
  ice: "こおり",
  fighting: "かくとう",
  poison: "どく",
  ground: "じめん",
  flying: "ひこう",
  psychic: "エスパー",
  bug: "むし",
  rock: "いわ",
  ghost: "ゴースト",
  dragon: "ドラゴン",
  dark: "あく",
  steel: "はがね",
  fairy: "フェアリー"
};

const statNames = {
  hp: "HP",
  attack: "こうげき",
  defense: "ぼうぎょ",
  "special-attack": "とくこう",
  "special-defense": "とくぼう",
  speed: "すばやさ"
};

const abilityNames = {
  overgrow: "しんりょく",
  blaze: "もうか",
  torrent: "げきりゅう",
  shield_dust: "りんぷん",
  shed_skin: "だっぴ",
  compound_eyes: "ふくがん",
  swarm: "むしのしらせ",
  keen_eye: "するどいめ",
  tangled_feet: "ちどりあし",
  guts: "こんじょう",
  intimidate: "いかく",
  static: "せいでんき",
  lightning_rod: "ひらいしん",
  sand_veil: "すながくれ",
  poison_point: "どくのトゲ",
  rivalry: "とうそうしん",
  cute_charm: "メロメロボディ",
  flash_fire: "もらいび",
  water_absorb: "ちょすい",
  chlorophyll: "ようりょくそ",
  effect_spore: "ほうし",
  synchronize: "シンクロ",
  clear_body: "クリアボディ",
  natural_cure: "しぜんかいふく",
  serene_grace: "てんのめぐみ",
  swift_swim: "すいすい",
  pressure: "プレッシャー",
  inner_focus: "せいしんりょく",
  mold_breaker: "かたやぶり",
  adaptability: "てきおうりょく",
  anticipation: "きけんよち",
  snow_warning: "ゆきふらし",
  drought: "ひでり",
  drizzle: "あめふらし",
  sand_stream: "すなおこし",
  download: "ダウンロード",
  multiscale: "マルチスケイル"
};

// =========================
// 共通関数
// =========================

// API取得（失敗時は最大3回再試行）
async function fetchAPI(url, retries = 3) {

  for (let attempt = 1; attempt <= retries; attempt++) {

    try {

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`APIエラー: ${response.status}`);
      }

      return await response.json();

    } catch (error) {

      console.error(
        `API取得失敗 (${attempt}/${retries}):`,
        url,
        error
      );

      if (attempt === retries) {
        throw error;
      }

      await new Promise(resolve =>
        setTimeout(resolve, 500 * attempt)
      );
    }
  }
}

function formatNumber(number) {
  return String(number).padStart(4, "0");
}

// 日本語名取得
// ja-Hrkt と ja の両方に対応
function getJapaneseName(names, fallback) {

  const japanese =
    names?.find(name => name.language.name === "ja-Hrkt") ||
    names?.find(name => name.language.name === "ja");

  return japanese ? japanese.name : fallback;
}

function getPokemonImage(pokemon, shiny = false) {

  const sprites = pokemon.sprites;

  if (shiny) {

    return (
      sprites.other?.["official-artwork"]?.front_shiny ||
      sprites.front_shiny ||
      sprites.other?.["official-artwork"]?.front_default ||
      sprites.front_default
    );
  }

  return (
    sprites.other?.["official-artwork"]?.front_default ||
    sprites.front_default
  );
}

function getJapaneseType(type) {
  return typeNames[type] || type;
}

function getTypeHTML(types) {

  return types.map(type => {

    const typeName = type.type.name;
    const japaneseName = getJapaneseType(typeName);

    return `
      <span class="type ${typeName}">
        ${japaneseName}
      </span>
    `;

  }).join("");
}

// =========================
// ポケモンデータ取得
// =========================

async function getPokemonData(url, japaneseName = null) {

  if (pokemonCache.has(url)) {

    const cached = pokemonCache.get(url);

    if (japaneseName) {
      cached.japaneseName = japaneseName;
    }

    return cached;
  }

  const pokemon = await fetchAPI(url);

  let name = japaneseName;

  if (!name) {

    const species = await fetchAPI(pokemon.species.url);

    name = getJapaneseName(
      species.names,
      pokemon.name
    );
  }

  const data = {
    ...pokemon,
    japaneseName: name
  };

  pokemonCache.set(url, data);

  return data;
}

// =========================
// ポケモンカード作成
// =========================

function createPokemonCard(pokemon) {

  const li = document.createElement("li");

  li.className = "pokemon-card";

  const favorite = isFavorite(pokemon.id);

  li.innerHTML = `
    <div class="card-inner">

      <div class="card-number">
        <span>No.${formatNumber(pokemon.id)}</span>
      </div>

      <div class="card-image">
        <img
          src="${getPokemonImage(pokemon)}"
          alt="${pokemon.japaneseName}"
          loading="lazy"
        >
      </div>

      <p class="card-name">
        ${pokemon.japaneseName}
      </p>

      <div class="card-types">
        ${getTypeHTML(pokemon.types)}
      </div>

      <button class="favorite-button">
        ${favorite ? "♥" : "♡"}
      </button>

    </div>
  `;

  li.addEventListener("click", () => {
    openDetail(pokemon);
  });

  const favoriteButton = li.querySelector(".favorite-button");

  favoriteButton.addEventListener("click", event => {

    event.stopPropagation();

    toggleFavorite(pokemon.id);

    favoriteButton.textContent = isFavorite(pokemon.id)
      ? "♥"
      : "♡";

    if (
      isFavoriteFilter ||
      selectedTypes.size > 0 ||
      searchInput.value.trim()
    ) {
      searchPokemon(searchInput.value);
    }

    if (
      currentDetailPokemon &&
      currentDetailPokemon.id === pokemon.id
    ) {
      updateDetailFavoriteButton();
    }
  });

  return li;
}

// =========================
// ポケモン一覧表示
// =========================

function renderPokemonList(pokemonArray) {

  pokemonList.innerHTML = "";

  if (pokemonArray.length === 0) {

    pokemonList.innerHTML = `
      <p>ポケモンが見つかりませんでした。</p>
    `;

    return;
  }

  pokemonArray.forEach(pokemon => {

    pokemonList.appendChild(
      createPokemonCard(pokemon)
    );

  });
}

// =========================
// 通常のポケモン一覧取得
// =========================

async function loadPokemon(page = 1) {

  currentPage = page;
  isSearching = false;

  const offset = (page - 1) * POKEMON_PER_PAGE;

  pokemonList.innerHTML = "<p>読み込み中...</p>";

  try {

    const data = await fetchAPI(
      `${API_URL}/pokemon/?limit=${POKEMON_PER_PAGE}&offset=${offset}`
    );

    const pokemonData = await Promise.all(
      data.results.map(result =>
        getPokemonData(result.url)
      )
    );

    currentPokemonList = pokemonData;

    renderCurrentPage();

    pageNumber.textContent = `PAGE ${currentPage}`;

    prevButton.disabled = currentPage === 1;

    nextButton.disabled = !data.next;

  } catch (error) {

    console.error(error);

    pokemonList.innerHTML = `
      <p>ポケモンの読み込みに失敗しました。</p>
    `;
  }
}

// =========================
// お気に入り
// =========================

function getFavorites() {

  return JSON.parse(
    localStorage.getItem("pokemon-favorites") || "[]"
  );
}

function saveFavorites(favorites) {

  localStorage.setItem(
    "pokemon-favorites",
    JSON.stringify(favorites)
  );
}

function isFavorite(id) {

  return getFavorites().includes(id);
}

function toggleFavorite(id) {

  let favorites = getFavorites();

  if (favorites.includes(id)) {

    favorites = favorites.filter(
      favoriteId => favoriteId !== id
    );

  } else {

    favorites.push(id);
  }

  saveFavorites(favorites);
}

async function loadFavoritePokemon() {

  pokemonList.innerHTML = "<p>読み込み中...</p>";

  const favorites = getFavorites();

  if (favorites.length === 0) {

    pokemonList.innerHTML = `
      <p>お気に入りはまだありません。</p>
    `;

    return;
  }

  try {

    const pokemonData = await Promise.all(
      favorites.map(id =>
        getPokemonData(`${API_URL}/pokemon/${id}/`)
      )
    );

    currentPokemonList = pokemonData;

    renderCurrentPage();

    pageNumber.textContent = "FAVORITES";

    prevButton.disabled = true;
    nextButton.disabled = true;

  } catch (error) {

    console.error(error);

    pokemonList.innerHTML = `
      <p>お気に入りの読み込みに失敗しました。</p>
    `;
  }
}

function renderCurrentPage() {

  let list = [...currentPokemonList];

  if (isFavoriteFilter) {

    list = list.filter(pokemon =>
      isFavorite(pokemon.id)
    );
  }

  renderPokemonList(list);
}

// =========================
// 日本語検索用データ取得
// =========================

async function getSpeciesIndex() {

  if (speciesIndex) {
    return speciesIndex;
  }

  // 新しいバージョンの保存データを使用
  const savedIndex = localStorage.getItem(
    "pokemon-japanese-index-v2"
  );

  if (savedIndex) {

    try {

      speciesIndex = JSON.parse(savedIndex);

      return speciesIndex;

    } catch (error) {

      console.error("保存データの読み込みに失敗:", error);

      localStorage.removeItem(
        "pokemon-japanese-index-v2"
      );
    }
  }

  pokemonList.innerHTML = `
    <p>日本語検索データを準備しています...</p>
    <p>初回のみ少し時間がかかります。</p>
  `;

  // ポケモンの種族一覧を取得
  const data = await fetchAPI(
    `${API_URL}/pokemon-species/?limit=2000`
  );

  const results = data.results;

  const index = new Array(results.length);

  let nextIndex = 0;

  // 同時に取得する数
  const WORKER_COUNT = 5;

  async function worker() {

    while (true) {

      const currentIndex = nextIndex++;

      if (currentIndex >= results.length) {
        return;
      }

      const species = await fetchAPI(
        results[currentIndex].url
      );

      // 日本語名を取得
      const japaneseName = getJapaneseName(
        species.names,
        species.name
      );

      // 通常の姿を取得
      const defaultVariety = species.varieties.find(
        variety => variety.is_default
      );

      index[currentIndex] = {
        id: species.id,
        name: species.name,
        japaneseName: japaneseName,
        pokemonUrl: defaultVariety
          ? defaultVariety.pokemon.url
          : `${API_URL}/pokemon/${species.id}/`
      };
    }
  }

  const workers = [];

  for (let i = 0; i < WORKER_COUNT; i++) {
    workers.push(worker());
  }

  await Promise.all(workers);

  // データを保存
  speciesIndex = index;

  try {

    localStorage.setItem(
      "pokemon-japanese-index-v2",
      JSON.stringify(index)
    );

  } catch (error) {

    console.warn(
      "検索データを保存できませんでした:",
      error
    );
  }

  return speciesIndex;
}

// =========================
// ポケモン検索
// =========================

async function searchPokemon(keyword = "") {

  const trimmedKeyword = keyword.trim().toLowerCase();
  const hasActiveFilter =
    trimmedKeyword !== "" ||
    isFavoriteFilter ||
    selectedTypes.size > 0;

  // 条件が何もない場合は通常の図鑑表示に戻す
  if (!hasActiveFilter) {
    isSearching = false;
    searchResults = [];
    await loadPokemon(1);
    return;
  }

  isSearching = true;
  currentPage = 1;
  pokemonList.innerHTML = "<p>ポケモンを検索しています...</p>";

  try {
    const index = await getSpeciesIndex();
    let matchedPokemon = [...index];

    // タイプフィルター：選択したタイプのいずれかを持つポケモン
    if (selectedTypes.size > 0) {
      const typeIdSet = new Set();

      const typeResults = await Promise.all(
        [...selectedTypes].map(type =>
          fetchAPI(`${API_URL}/type/${type}/`)
        )
      );

      typeResults.forEach(typeData => {
        typeData.pokemon.forEach(item => {
          const match = item.pokemon.url.match(/\/pokemon\/(\d+)\/?$/);
          if (match) {
            typeIdSet.add(Number(match[1]));
          }
        });
      });

      matchedPokemon = matchedPokemon.filter(pokemon =>
        typeIdSet.has(pokemon.id)
      );
    }

    // 日本語名・英語名・図鑑番号で検索
    if (trimmedKeyword) {
      matchedPokemon = matchedPokemon.filter(pokemon =>
        pokemon.japaneseName.toLowerCase().includes(trimmedKeyword) ||
        pokemon.name.toLowerCase().includes(trimmedKeyword) ||
        String(pokemon.id) === trimmedKeyword
      );
    }

    // お気に入りフィルター
    if (isFavoriteFilter) {
      matchedPokemon = matchedPokemon.filter(pokemon =>
        isFavorite(pokemon.id)
      );
    }

    searchResults = matchedPokemon.sort((a, b) => a.id - b.id);
    await loadSearchPage(1);

  } catch (error) {
    console.error("検索・フィルターエラー:", error);
    pokemonList.innerHTML = `
      <p>検索に失敗しました。</p>
      <p>時間をおいて、もう一度お試しください。</p>
    `;
  }
}

// =========================
// 検索結果ページ表示
// =========================

async function loadSearchPage(page) {

  currentPage = page;

  const start = (page - 1) * POKEMON_PER_PAGE;

  const pageResults = searchResults.slice(
    start,
    start + POKEMON_PER_PAGE
  );

  pokemonList.innerHTML = "<p>読み込み中...</p>";

  try {

    const pokemonData = await Promise.all(
      pageResults.map(result =>
        getPokemonData(
          result.pokemonUrl,
          result.japaneseName
        )
      )
    );

    currentPokemonList = pokemonData;

    renderPokemonList(pokemonData);

    pageNumber.textContent = `SEARCH PAGE ${page}`;

    prevButton.disabled = page === 1;

    nextButton.disabled =
      start + POKEMON_PER_PAGE >= searchResults.length;

  } catch (error) {

    console.error(error);

    pokemonList.innerHTML = `
      <p>検索結果の読み込みに失敗しました。</p>
    `;
  }
}

// =========================
// 詳細画面
// =========================

function openDetail(pokemon) {

  currentDetailPokemon = pokemon;
  isShiny = false;

  detailName.textContent = pokemon.japaneseName;

  detailNumber.textContent =
    `全国図鑑 No.${formatNumber(pokemon.id)}`;

  detailImage.src = getPokemonImage(pokemon);
  detailImage.alt = pokemon.japaneseName;

  detailTypes.innerHTML = getTypeHTML(pokemon.types);

  // ステータス
  detailStats.innerHTML = "";

  pokemon.stats.forEach(stat => {

    const statName = stat.stat.name;
    const japaneseName = statNames[statName] || statName;
    const value = stat.base_stat;

    const row = document.createElement("div");

    row.className = "stat-row";

    row.innerHTML = `
      <div class="stat-label">
        <span>${japaneseName}</span>
        <span>${value}</span>
      </div>

      <div class="stat-bar">
        <div
          class="stat-fill"
          style="width: ${Math.min(value / 255 * 100, 100)}%"
        ></div>
      </div>
    `;

    detailStats.appendChild(row);
  });

  detailHeight.textContent =
    `身長：${pokemon.height / 10} m`;

  detailWeight.textContent =
    `体重：${pokemon.weight / 10} kg`;

  const abilities = pokemon.abilities.map(ability => {

    const name = ability.ability.name;

    return abilityNames[name] || name;

  });

  detailAbilities.textContent =
    `特性：${abilities.join(" / ")}`;

  updateDetailFavoriteButton();

  shinyButton.textContent = "✨ 色違いに切り替え";

  detailDialog.showModal();
}

// =========================
// 色違い切り替え
// =========================

shinyButton.addEventListener("click", () => {

  if (!currentDetailPokemon) {
    return;
  }

  isShiny = !isShiny;

  detailImage.src = getPokemonImage(
    currentDetailPokemon,
    isShiny
  );

  shinyButton.textContent = isShiny
    ? "通常色に戻す"
    : "✨ 色違いに切り替え";
});

// =========================
// 詳細画面のお気に入り
// =========================

function updateDetailFavoriteButton() {

  if (!currentDetailPokemon) {
    return;
  }

  detailFavoriteButton.textContent =
    isFavorite(currentDetailPokemon.id)
      ? "♥ お気に入り解除"
      : "♥ お気に入り登録";
}

detailFavoriteButton.addEventListener("click", () => {

  if (!currentDetailPokemon) {
    return;
  }

  toggleFavorite(currentDetailPokemon.id);

  updateDetailFavoriteButton();

  if (
    isFavoriteFilter ||
    selectedTypes.size > 0 ||
    searchInput.value.trim()
  ) {
    searchPokemon(searchInput.value);
  }
});

// =========================
// 詳細画面を閉じる
// =========================

closeDetailButton.addEventListener("click", () => {
  detailDialog.close();
});

detailDialog.addEventListener("click", event => {

  if (event.target === detailDialog) {
    detailDialog.close();
  }
});

// =========================
// ダークモード
// =========================

function loadTheme() {

  const savedTheme = localStorage.getItem("pokemon-theme");

  if (savedTheme === "dark") {

    document.body.classList.add("dark");

    themeButton.textContent = "☀️ ライトモード";

  } else {

    document.body.classList.remove("dark");

    themeButton.textContent = "🌙 ダークモード";
  }
}

themeButton.addEventListener("click", () => {

  document.body.classList.toggle("dark");

  const isDark = document.body.classList.contains("dark");

  localStorage.setItem(
    "pokemon-theme",
    isDark ? "dark" : "light"
  );

  themeButton.textContent = isDark
    ? "☀️ ライトモード"
    : "🌙 ダークモード";
});

// =========================
// 今日のポケモン
// =========================

function getTodayDate() {

  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

async function getDailyPokemon() {

  const today = getTodayDate();

  let savedDate = localStorage.getItem(
    "pokemon-of-the-day-date"
  );

  let savedId = localStorage.getItem(
    "pokemon-of-the-day-id"
  );

  if (savedDate !== today || !savedId) {

    const speciesData = await fetchAPI(
      `${API_URL}/pokemon-species/`
    );

    const maxId = speciesData.count;

    savedId = Math.floor(
      Math.random() * maxId
    ) + 1;

    localStorage.setItem(
      "pokemon-of-the-day-date",
      today
    );

    localStorage.setItem(
      "pokemon-of-the-day-id",
      savedId
    );
  }

  const species = await fetchAPI(
    `${API_URL}/pokemon-species/${savedId}/`
  );

  const japaneseName = getJapaneseName(
    species.names,
    species.name
  );

  const defaultVariety = species.varieties.find(
    variety => variety.is_default
  );

  if (!defaultVariety) {
    throw new Error("ポケモンのデータが見つかりません。");
  }

  return await getPokemonData(
    defaultVariety.pokemon.url,
    japaneseName
  );
}

// =========================
// 今日のポケモン表示
// =========================

function renderDailyPokemon(pokemon) {

  dailyPokemonArea.innerHTML = `
    <div class="daily-card">

      <div class="daily-card-inner">

        <div class="daily-card-number">
          No.${formatNumber(pokemon.id)}
        </div>

        <img
          class="daily-card-image"
          src="${getPokemonImage(pokemon)}"
          alt="${pokemon.japaneseName}"
        >

        <div class="daily-card-name">
          ${pokemon.japaneseName}
        </div>

        <div class="card-types">
          ${getTypeHTML(pokemon.types)}
        </div>

      </div>

    </div>
  `;

  const dailyCard = dailyPokemonArea.querySelector(
    ".daily-card"
  );

  dailyCard.addEventListener("click", () => {
    openDetail(pokemon);
  });
}

// =========================
// 今日のポケモンボタン
// =========================

dailyPokemonButton.addEventListener("click", async () => {

  dailyPokemonButton.disabled = true;

  dailyPokemonButton.textContent =
    "🔍 ポケモンを探しています...";

  dailyPokemonArea.innerHTML = `
    <div class="daily-placeholder">
      <p>今日のポケモンを探しています...</p>
    </div>
  `;

  try {

    const pokemon = await getDailyPokemon();

    renderDailyPokemon(pokemon);

    dailyPokemonButton.textContent =
      "✨ 今日のポケモンを見る";

  } catch (error) {

    console.error(error);

    dailyPokemonArea.innerHTML = `
      <div class="daily-placeholder">
        <p>ポケモンの取得に失敗しました。</p>
        <p>もう一度ボタンを押してください。</p>
      </div>
    `;

    dailyPokemonButton.textContent = "もう一度試す";

  } finally {

    dailyPokemonButton.disabled = false;
  }
});

// =========================
// イベント設定
// =========================

let searchTimer = null;

searchInput.addEventListener("input", () => {

  clearTimeout(searchTimer);

  searchTimer = setTimeout(() => {

    searchPokemon(searchInput.value);

  }, 400);
});

// お気に入りフィルター
favoriteFilterButton.addEventListener("click", async () => {

  isFavoriteFilter = !isFavoriteFilter;

  favoriteFilterButton.textContent = isFavoriteFilter
    ? "♥ すべて表示"
    : "♥ お気に入りのみ";

  await searchPokemon(searchInput.value);
});

// タイプフィルター：複数選択に対応
typeFilterButtons.forEach(button => {
  button.addEventListener("click", async () => {
    const type = button.dataset.type;

    if (selectedTypes.has(type)) {
      selectedTypes.delete(type);
      button.classList.remove("active");
    } else {
      selectedTypes.add(type);
      button.classList.add("active");
    }

    await searchPokemon(searchInput.value);
  });
});

// タイプフィルターをリセット
if (clearTypeFilterButton) {
  clearTypeFilterButton.addEventListener("click", async () => {
    selectedTypes.clear();
    typeFilterButtons.forEach(button => {
      button.classList.remove("active");
    });

    await searchPokemon(searchInput.value);
  });
}

// 前のページ
prevButton.addEventListener("click", () => {

  if (currentPage <= 1) {
    return;
  }

  if (isSearching) {

    loadSearchPage(currentPage - 1);

  } else if (isFavoriteFilter) {

    return;

  } else {

    loadPokemon(currentPage - 1);
  }
});

// 次のページ
nextButton.addEventListener("click", () => {

  if (isSearching) {

    loadSearchPage(currentPage + 1);

  } else if (isFavoriteFilter) {

    return;

  } else {

    loadPokemon(currentPage + 1);
  }
});

// =========================
// 初期化
// =========================

loadTheme();

loadPokemon(1);

// =========================
// 追加機能：画面切り替え
// =========================

const featureNavButtons = document.querySelectorAll('.feature-nav-button');
const mainSections = document.querySelectorAll('.main-section');

featureNavButtons.forEach(button => {
  button.addEventListener('click', () => {
    const targetId = `${button.dataset.section}-section`;
    mainSections.forEach(section => {
      section.hidden = section.id !== targetId;
    });
    featureNavButtons.forEach(item => item.classList.toggle('active', item === button));
    if (targetId === 'quiz-section' && !quizInitialized) startQuiz();
    if (targetId === 'gacha-section') renderGachaCollection();
  });
});

// =========================
// 追加機能：シルエットクイズ
// =========================

const quizImage = document.getElementById('quiz-image');
const quizQuestion = document.getElementById('quiz-question');
const quizChoices = document.getElementById('quiz-choices');
const quizResult = document.getElementById('quiz-result');
const quizScoreElement = document.getElementById('quiz-score');
const quizStreakElement = document.getElementById('quiz-streak');
const quizNextButton = document.getElementById('quiz-next-button');
const quizStartButton = document.getElementById('quiz-start-button');

let quizAnswer = null;
let quizScore = 0;
let quizStreak = 0;
let quizInitialized = false;
let quizAnswered = false;

async function startQuiz() {
  if (!quizImage || !quizChoices) return;
  quizInitialized = true;
  quizScore = 0;
  quizStreak = 0;
  updateQuizScore();
  await loadQuizQuestion();
}

function updateQuizScore() {
  if (quizScoreElement) quizScoreElement.textContent = quizScore;
  if (quizStreakElement) quizStreakElement.textContent = quizStreak;
}

async function loadQuizQuestion() {
  quizAnswered = false;
  quizNextButton.style.display = 'none';
  quizChoices.innerHTML = '<p>問題を読み込んでいます...</p>';
  quizResult.textContent = '';
  quizImage.style.filter = 'brightness(0)';
  try {
    const index = await getSpeciesIndex();
    if (index.length < 4) throw new Error('問題データが不足しています');
    const shuffled = [...index].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, 4);
    const answer = selected[Math.floor(Math.random() * selected.length)];
    const pokemon = await getPokemonData(answer.pokemonUrl, answer.japaneseName);
    quizAnswer = answer;
    quizImage.src = getPokemonImage(pokemon);
    quizImage.alt = 'ポケモンのシルエット';
    quizQuestion.textContent = 'このポケモンは誰？';
    quizChoices.innerHTML = '';
    selected.sort(() => Math.random() - 0.5).forEach(choice => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-choice';
      button.textContent = choice.japaneseName;
      button.addEventListener('click', () => answerQuiz(choice, button));
      quizChoices.appendChild(button);
    });
  } catch (error) {
    console.error('クイズ読み込みエラー:', error);
    quizChoices.innerHTML = '<p>問題の読み込みに失敗しました。もう一度お試しください。</p>';
  }
}

function answerQuiz(choice, selectedButton) {
  if (quizAnswered) return;
  quizAnswered = true;
  const buttons = [...quizChoices.querySelectorAll('button')];
  buttons.forEach(button => {
    button.disabled = true;
    if (button.textContent === quizAnswer.japaneseName) button.classList.add('correct');
  });
  if (choice.id === quizAnswer.id) {
    quizScore++;
    quizStreak++;
    quizResult.textContent = '正解！';
    quizResult.className = 'quiz-result correct';
  } else {
    quizStreak = 0;
    selectedButton.classList.add('incorrect');
    quizResult.textContent = `不正解！正解は「${quizAnswer.japaneseName}」`;
    quizResult.className = 'quiz-result incorrect';
  }
  quizImage.style.filter = 'none';
  updateQuizScore();
  quizNextButton.style.display = 'inline-block';
}

if (quizNextButton) quizNextButton.addEventListener('click', loadQuizQuestion);
if (quizStartButton) quizStartButton.addEventListener('click', startQuiz);

// =========================
// 追加機能：ポケモンガチャ
// =========================

const gachaButton = document.getElementById('gacha-button');
const gachaPlaceholder = document.getElementById('gacha-placeholder');
const gachaResult = document.getElementById('gacha-result');
const gachaImage = document.getElementById('gacha-image');
const gachaName = document.getElementById('gacha-name');
const gachaNumber = document.getElementById('gacha-number');
const gachaRarity = document.getElementById('gacha-rarity');
const gachaCollection = document.getElementById('gacha-collection');
const gachaCollectionCount = document.getElementById('gacha-collection-count');
const GACHA_STORAGE_KEY = 'pokemon-gacha-collection';

function getGachaCollection() {
  try {
    return JSON.parse(localStorage.getItem(GACHA_STORAGE_KEY) || '[]');
  } catch (error) {
    console.warn('ガチャ履歴を読み込めません:', error);
    return [];
  }
}

function saveGachaCollection(collection) {
  localStorage.setItem(GACHA_STORAGE_KEY, JSON.stringify(collection));
}

function rollRarity(species) {
  if (species.is_legendary || species.is_mythical) {
    return { label: '★★★ LEGENDARY', className: 'rarity-legendary' };
  }
  const value = Math.random() * 100;
  if (value < 2) return { label: '★★★ SSR', className: 'rarity-legendary' };
  if (value < 10) return { label: '★★ SR', className: 'rarity-super-rare' };
  if (value < 30) return { label: '★ RARE', className: 'rarity-rare' };
  return { label: 'NORMAL', className: 'rarity-common' };
}

async function drawGacha() {
  if (!gachaButton) return;
  gachaButton.disabled = true;
  gachaButton.textContent = '召喚中...';
  gachaPlaceholder.hidden = false;
  gachaPlaceholder.innerHTML = '<span>?</span><p>ポケモンを召喚しています...</p>';
  gachaResult.hidden = true;
  try {
    const data = await fetchAPI(`${API_URL}/pokemon-species/?limit=2000`);
    const id = Math.floor(Math.random() * data.count) + 1;
    const species = await fetchAPI(`${API_URL}/pokemon-species/${id}/`);
    const japaneseName = getJapaneseName(species.names, species.name);
    const variety = species.varieties.find(item => item.is_default);
    if (!variety) throw new Error('ポケモンのデータがありません');
    const pokemon = await getPokemonData(variety.pokemon.url, japaneseName);
    const rarity = rollRarity(species);
    gachaImage.src = getPokemonImage(pokemon);
    gachaImage.alt = pokemon.japaneseName;
    gachaName.textContent = pokemon.japaneseName;
    gachaNumber.textContent = `全国図鑑 No.${formatNumber(pokemon.id)}`;
    gachaRarity.textContent = rarity.label;
    gachaRarity.className = `gacha-rarity ${rarity.className}`;
    gachaPlaceholder.hidden = true;
    gachaResult.hidden = false;
    const collection = getGachaCollection();
    collection.unshift({ id: pokemon.id, name: pokemon.japaneseName, image: getPokemonImage(pokemon), rarity: rarity.label, rarityClass: rarity.className });
    saveGachaCollection(collection.slice(0, 100));
    renderGachaCollection();
  } catch (error) {
    console.error('ガチャエラー:', error);
    gachaPlaceholder.innerHTML = '<p>ガチャに失敗しました。もう一度お試しください。</p>';
  } finally {
    gachaButton.disabled = false;
    gachaButton.textContent = '🎲 もう一度ガチャを回す';
  }
}

function renderGachaCollection() {
  if (!gachaCollection) return;
  const collection = getGachaCollection();
  const uniqueCount = new Set(collection.map(item => item.id)).size;
  if (gachaCollectionCount) gachaCollectionCount.textContent = `獲得数：${collection.length}回 ／ 図鑑登録：${uniqueCount}種類`;
  if (collection.length === 0) {
    gachaCollection.innerHTML = '<p class="gacha-collection-empty">まだポケモンを獲得していません。</p>';
    return;
  }
  gachaCollection.innerHTML = '';
  collection.forEach(item => {
    const card = document.createElement('div');
    card.className = 'gacha-collection-item';
    card.innerHTML = `<img src="${item.image}" alt=""><p>${item.name}</p><small class="${item.rarityClass}">${item.rarity}</small>`;
    card.addEventListener('click', async () => {
      try {
        const pokemon = await getPokemonData(`${API_URL}/pokemon/${item.id}/`, item.name);
        openDetail(pokemon);
      } catch (error) {
        console.error(error);
      }
    });
    gachaCollection.appendChild(card);
  });
}

if (gachaButton) gachaButton.addEventListener('click', drawGacha);
renderGachaCollection();

// =========================
// 追加機能：進化系統
// =========================

const evolutionContainer = document.getElementById('evolution-chain');
const evolutionCache = new Map();

function getIdFromSpeciesUrl(url) {
  const match = url.match(/\/pokemon-species\/(\d+)\/?$/);
  return match ? Number(match[1]) : null;
}

function flattenEvolutionChain(node, result = []) {
  if (!node) return result;
  result.push(node);
  node.evolves_to.forEach(child => flattenEvolutionChain(child, result));
  return result;
}

async function renderEvolutionChain(pokemon) {
  if (!evolutionContainer || !pokemon) return;
  evolutionContainer.innerHTML = '<p>進化系統を読み込んでいます...</p>';
  try {
    const species = await fetchAPI(pokemon.species.url);
    const chainUrl = species.evolution_chain?.url;
    if (!chainUrl) {
      evolutionContainer.innerHTML = '<p class="evolution-empty">進化系統の情報はありません。</p>';
      return;
    }
    let chain = evolutionCache.get(chainUrl);
    if (!chain) {
      chain = await fetchAPI(chainUrl);
      evolutionCache.set(chainUrl, chain);
    }
    const nodes = flattenEvolutionChain(chain.chain);
    if (nodes.length <= 1) {
      evolutionContainer.innerHTML = '<p class="evolution-empty">このポケモンに進化系統はありません。</p>';
      return;
    }
    const index = await getSpeciesIndex();
    const entries = await Promise.all(nodes.map(async node => {
      const id = getIdFromSpeciesUrl(node.species.url);
      const indexed = index.find(item => item.id === id);
      const speciesData = indexed ? null : await fetchAPI(node.species.url);
      const name = indexed?.japaneseName || getJapaneseName(speciesData?.names, node.species.name);
      const pokemonUrl = indexed?.pokemonUrl || `${API_URL}/pokemon/${id}/`;
      return getPokemonData(pokemonUrl, name);
    }));
    evolutionContainer.innerHTML = '';
    entries.forEach((entry, i) => {
      if (i > 0) {
        const arrow = document.createElement('span');
        arrow.className = 'evolution-arrow';
        arrow.textContent = '→';
        evolutionContainer.appendChild(arrow);
      }
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `evolution-item${entry.id === pokemon.id ? ' current' : ''}`;
      item.innerHTML = `<img src="${getPokemonImage(entry)}" alt=""><span>${entry.japaneseName}</span>`;
      item.addEventListener('click', () => openDetail(entry));
      evolutionContainer.appendChild(item);
    });
  } catch (error) {
    console.error('進化系統の取得エラー:', error);
    evolutionContainer.innerHTML = '<p class="evolution-empty">進化系統を読み込めませんでした。</p>';
  }
}

// 詳細画面を開くたびに進化系統を更新
const originalOpenDetail = openDetail;
openDetail = function (pokemon) {
  originalOpenDetail(pokemon);
  renderEvolutionChain(pokemon);
};
