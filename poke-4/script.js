
const pokemonList = document.querySelector("#pokemon-list");
const prevButton = document.querySelector("#prev-button");
const nextButton = document.querySelector("#next-button");
const themeButton = document.querySelector("#theme-button");
const searchInput = document.querySelector("#search-input");
const favoriteFilter = document.querySelector("#favorite-filter");

const dialog = document.querySelector("#detail-dialog");
const closeDetail = document.querySelector("#close-detail");

let offset = 0;
const limit = 10;

let currentPokemon = [];
let selectedPokemon = null;
let showShiny = false;
let showFavoritesOnly = false;

// タイプの日本語名
const typeNames = {
  normal: "ノーマル",
  fire: "ほのお",
  water: "みず",
  grass: "くさ",
  electric: "でんき",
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
  attack: "攻撃",
  defense: "防御",
  "special-attack": "特攻",
  "special-defense": "特防",
  speed: "素早さ"
};

// お気に入りを保存
let favorites = JSON.parse(
  localStorage.getItem("pokemon-favorites") || "[]"
);

function saveFavorites() {
  localStorage.setItem(
    "pokemon-favorites",
    JSON.stringify(favorites)
  );
}

// お気に入り切り替え
function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter(item => item !== id);
  } else {
    favorites.push(id);
  }

  saveFavorites();
  renderPokemon();
}

// ダークモード
function setTheme(isDark) {
  document.body.classList.toggle("dark", isDark);

  themeButton.textContent = isDark
    ? "☀️ ライトモード"
    : "🌙 ダークモード";

  localStorage.setItem(
    "pokemon-theme",
    isDark ? "dark" : "light"
  );
}

setTheme(localStorage.getItem("pokemon-theme") === "dark");

themeButton.addEventListener("click", () => {
  setTheme(!document.body.classList.contains("dark"));
});

// ポケモン取得
async function getPokemonList() {
  try {
    pokemonList.innerHTML = "<p>読み込み中...</p>";

    const response = await fetch(
      `https://pokeapi.co/api/v2/pokemon/?limit=${limit}&offset=${offset}`
    );

    if (!response.ok) {
      throw new Error("ポケモン一覧を取得できませんでした");
    }

    const data = await response.json();

    currentPokemon = await Promise.all(
      data.results.map(async pokemon => {
        const detailResponse = await fetch(pokemon.url);

        if (!detailResponse.ok) {
          throw new Error("詳細情報を取得できませんでした");
        }

        const detail = await detailResponse.json();

        const speciesResponse = await fetch(detail.species.url);
        const species = await speciesResponse.json();

        const japaneseName =
          species.names.find(
            item => item.language.name === "ja"
          )?.name ||
          species.names.find(
            item => item.language.name === "ja-Hrkt"
          )?.name ||
          pokemon.name;

        return {
          id: detail.id,
          name: japaneseName,
          englishName: pokemon.name,
          image:
            detail.sprites.other?.["official-artwork"]?.front_default ||
            detail.sprites.front_default,
          shinyImage:
            detail.sprites.other?.["official-artwork"]?.front_shiny ||
            detail.sprites.front_shiny,
          types: detail.types.map(item => item.type.name),
          stats: detail.stats,
          height: detail.height,
          weight: detail.weight,
          abilities: detail.abilities.map(
            item => item.ability.name
          )
        };
      })
    );

    prevButton.disabled = !data.previous;
    nextButton.disabled = !data.next;

    document.querySelector("#page-number").textContent =
      `PAGE ${Math.floor(offset / limit) + 1}`;

    renderPokemon();

  } catch (error) {
    pokemonList.textContent = error.message;
    console.error(error);
  }
}

// ポケモンカード表示
function renderPokemon() {
  pokemonList.innerHTML = "";

  const keyword = searchInput.value.trim().toLowerCase();

  const filtered = currentPokemon.filter(pokemon => {
    const matchesSearch =
      pokemon.name.toLowerCase().includes(keyword) ||
      pokemon.englishName.includes(keyword) ||
      String(pokemon.id).includes(keyword);

    const matchesFavorite =
      !showFavoritesOnly || favorites.includes(pokemon.id);

    return matchesSearch && matchesFavorite;
  });

  if (filtered.length === 0) {
    pokemonList.textContent = "ポケモンが見つかりませんでした。";
    return;
  }

  filtered.forEach(pokemon => {
    const li = document.createElement("li");
    li.className = "pokemon-card";

    const inner = document.createElement("div");
    inner.className = "card-inner";

    const number = document.createElement("div");
    number.className = "card-number";

    const label = document.createElement("span");
    label.textContent = "POKEMON";

    const id = document.createElement("span");
    id.textContent = `NO.${String(pokemon.id).padStart(3, "0")}`;

    number.append(label, id);

    const imageArea = document.createElement("div");
    imageArea.className = "card-image";

    const img = document.createElement("img");
    img.src = pokemon.image || "";
    img.alt = pokemon.name;
    img.loading = "lazy";

    imageArea.appendChild(img);

    const name = document.createElement("p");
    name.className = "card-name";
    name.textContent = pokemon.name;

    const types = document.createElement("div");
    types.className = "card-types";

    pokemon.types.forEach(type => {
      const badge = document.createElement("span");
      badge.className = `type ${type}`;
      badge.textContent = typeNames[type] || type;
      types.appendChild(badge);
    });

    const favoriteButton = document.createElement("button");
    favoriteButton.className = "favorite-button";

    favoriteButton.textContent =
      favorites.includes(pokemon.id) ? "♥" : "♡";

    favoriteButton.addEventListener("click", event => {
      event.stopPropagation();
      toggleFavorite(pokemon.id);
    });

    inner.append(number, imageArea, name, types, favoriteButton);
    li.appendChild(inner);

    li.addEventListener("click", () => {
      openDetail(pokemon);
    });

    pokemonList.appendChild(li);
  });
}

// 検索
searchInput.addEventListener("input", renderPokemon);

// お気に入りだけ表示
favoriteFilter.addEventListener("click", () => {
  showFavoritesOnly = !showFavoritesOnly;

  favoriteFilter.textContent = showFavoritesOnly
    ? "♥ すべて表示"
    : "♥ お気に入りのみ";

  renderPokemon();
});

// 詳細画面
function openDetail(pokemon) {
  selectedPokemon = pokemon;
  showShiny = false;

  renderDetail();
  dialog.showModal();
}

function renderDetail() {
  const pokemon = selectedPokemon;

  document.querySelector("#detail-name").textContent =
    pokemon.name;

  document.querySelector("#detail-number").textContent =
    `図鑑番号：${String(pokemon.id).padStart(3, "0")}`;

  updateDetailImage();

  const typesArea = document.querySelector("#detail-types");
  typesArea.innerHTML = "";

  pokemon.types.forEach(type => {
    const badge = document.createElement("span");
    badge.className = `type ${type}`;
    badge.textContent = typeNames[type] || type;
    typesArea.appendChild(badge);
  });

  // ステータス
  const statsArea = document.querySelector("#detail-stats");
  statsArea.innerHTML = "";

  pokemon.stats.forEach(stat => {
    const row = document.createElement("div");
    row.className = "stat-row";

    const label = document.createElement("div");
    label.className = "stat-label";

    const name = document.createElement("span");
    name.textContent = statNames[stat.stat.name] || stat.stat.name;

    const value = document.createElement("span");
    value.textContent = stat.base_stat;

    label.append(name, value);

    const bar = document.createElement("div");
    bar.className = "stat-bar";

    const fill = document.createElement("div");
    fill.className = "stat-fill";
    fill.style.width =
      `${Math.min(stat.base_stat / 255 * 100, 100)}%`;

    bar.appendChild(fill);
    row.append(label, bar);
    statsArea.appendChild(row);
  });

  document.querySelector("#detail-height").textContent =
    `高さ：${pokemon.height / 10} m`;

  document.querySelector("#detail-weight").textContent =
    `重さ：${pokemon.weight / 10} kg`;

  document.querySelector("#detail-abilities").textContent =
    `特性：${pokemon.abilities.join("、")}`;

  document.querySelector("#detail-favorite").textContent =
    favorites.includes(pokemon.id)
      ? "♥ お気に入り解除"
      : "♡ お気に入り登録";

  document.querySelector("#shiny-button").textContent =
    showShiny
      ? "✨ 通常色に戻す"
      : "✨ 色違いに切り替え";
}

// 通常色・色違い画像切り替え
function updateDetailImage() {
  const image = document.querySelector("#detail-image");

  image.src =
    showShiny && selectedPokemon.shinyImage
      ? selectedPokemon.shinyImage
      : selectedPokemon.image || "";

  image.alt = selectedPokemon.name;
}

// 色違いボタン
document.querySelector("#shiny-button").addEventListener(
  "click",
  () => {
    showShiny = !showShiny;
    updateDetailImage();
    document.querySelector("#shiny-button").textContent =
      showShiny
        ? "✨ 通常色に戻す"
        : "✨ 色違いに切り替え";
  }
);

// 詳細画面のお気に入り
document.querySelector("#detail-favorite").addEventListener(
  "click",
  () => {
    toggleFavorite(selectedPokemon.id);

    document.querySelector("#detail-favorite").textContent =
      favorites.includes(selectedPokemon.id)
        ? "♥ お気に入り解除"
        : "♡ お気に入り登録";
  }
);

// 詳細画面を閉じる
closeDetail.addEventListener("click", () => {
  dialog.close();
});

dialog.addEventListener("click", event => {
  if (event.target === dialog) {
    dialog.close();
  }
});

// 前へ
prevButton.addEventListener("click", () => {
  if (offset >= limit) {
    offset -= limit;
    getPokemonList();
  }
});

// 次へ
nextButton.addEventListener("click", () => {
  offset += limit;
  getPokemonList();
});

// 初回読み込み
getPokemonList();
