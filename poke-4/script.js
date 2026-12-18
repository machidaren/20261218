const pokemonList = document.querySelector("#pokemon-list");
const prevButton = document.querySelector("#prev-button");
const nextButton = document.querySelector("#next-button");

let offset = 0;
const limit = 10;

// ポケモン一覧を取得する関数
async function getPokemonList() {
  try {
    const response = await fetch(
      `https://pokeapi.co/api/v2/pokemon/?limit=${limit}&offset=${offset}`,
    );

    if (!response.ok) {
      throw new Error("データの取得に失敗しました");
    }

    const data = await response.json();

    pokemonList.innerHTML = "";

    // 取得したポケモンを一覧表示
    for (const pokemon of data.results) {
      // ポケモンの詳細情報を取得
      const detailResponse = await fetch(pokemon.url);
      const detailData = await detailResponse.json();

      // ポケモンの種族情報を取得
      const speciesResponse = await fetch(detailData.species.url);
      const speciesData = await speciesResponse.json();

      // 日本語名を取得
      const japaneseName =
        speciesData.names.find((item) => item.language.name === "ja")?.name ||
        speciesData.names.find((item) => item.language.name === "ja-Hrkt")
          ?.name ||
        pokemon.name;

      const li = document.createElement("li");

      li.innerHTML = `
        <img src="${detailData.sprites.front_default}">
        <p>${japaneseName}</p>
        <p>図鑑番号：${detailData.id}</p>
      `;

      pokemonList.appendChild(li);
    }

    // ページ切り替えボタンの状態を変更
    prevButton.disabled = !data.previous;
    nextButton.disabled = !data.next;
  } catch (error) {
    pokemonList.textContent = error.message;
  }
}

// 前の10件を取得
prevButton.addEventListener("click", () => {
  offset -= limit;
  getPokemonList();
});

// 次の10件を取得
nextButton.addEventListener("click", () => {
  offset += limit;
  getPokemonList();
});

// 初回表示
getPokemonList();

// ダークモード切り替え
const themeButton = document.querySelector("#theme-button");

// 保存された設定を読み込む
const savedTheme = localStorage.getItem("theme");

if (savedTheme === "dark") {
  document.body.classList.add("dark");
  themeButton.textContent = "ライトモード";
}

// ボタンをクリックしたとき
themeButton.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  const isDark = document.body.classList.contains("dark");

  themeButton.textContent = isDark
    ? "ライトモード"
    : "ダークモード";

  localStorage.setItem("theme", isDark ? "dark" : "light");
});