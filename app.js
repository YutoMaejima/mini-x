// Supabase クライアント初期化
const { createClient } = supabase;
const sb = createClient(window.APP_CONFIG.SUPABASE_URL, window.APP_CONFIG.SUPABASE_ANON_KEY);

// DOM
const authSection = document.getElementById("authSection");
const appSection = document.getElementById("appSection");
const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authSubmit = document.getElementById("authSubmit");
const toggleAuth = document.getElementById("toggleAuth");
const authMsg = document.getElementById("authMsg");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const userArea = document.getElementById("userArea");
const userEmail = document.getElementById("userEmail");
const logoutBtn = document.getElementById("logoutBtn");
const postForm = document.getElementById("postForm");
const postContent = document.getElementById("postContent");
const charCount = document.getElementById("charCount");
const timeline = document.getElementById("timeline");

let mode = "login"; // "login" | "signup"

// ---- 認証 UI 切替 ----
toggleAuth.addEventListener("click", (e) => {
  e.preventDefault();
  mode = mode === "login" ? "signup" : "login";
  if (mode === "signup") {
    authTitle.textContent = "新規登録";
    authSubmit.textContent = "登録";
    toggleAuth.textContent = "アカウントをお持ちの方はこちら（ログイン）";
  } else {
    authTitle.textContent = "ログイン";
    authSubmit.textContent = "ログイン";
    toggleAuth.textContent = "アカウントをお持ちでない方はこちら（新規登録）";
  }
  authMsg.textContent = "";
  authMsg.className = "msg";
});

// ---- 認証 送信 ----
authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authSubmit.disabled = true;
  authMsg.textContent = "";
  authMsg.className = "msg";

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  try {
    if (mode === "signup") {
      const { error } = await sb.auth.signUp({ email, password });
      if (error) throw error;
      authMsg.textContent = "登録しました。確認メールが届く場合は確認してからログインしてください。";
      authMsg.className = "msg success";
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
  } catch (err) {
    authMsg.textContent = err.message || "エラーが発生しました";
    authMsg.className = "msg error";
  } finally {
    authSubmit.disabled = false;
  }
});

// ---- ログアウト ----
logoutBtn.addEventListener("click", async () => {
  await sb.auth.signOut();
});

// ---- 投稿 ----
postContent.addEventListener("input", () => {
  charCount.textContent = `${postContent.value.length} / 280`;
});

postForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const content = postContent.value.trim();
  if (!content) return;

  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;

  const { error } = await sb.from("posts").insert({
    content,
    user_id: user.id,
    author_email: user.email,
  });

  if (error) {
    alert("投稿に失敗しました: " + error.message);
    return;
  }
  postContent.value = "";
  charCount.textContent = "0 / 280";
  await loadTimeline();
});

// ---- タイムライン読み込み ----
async function loadTimeline() {
  timeline.innerHTML = '<p class="loading">読み込み中...</p>';
  const { data, error } = await sb
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    timeline.innerHTML = `<p class="empty">読み込みに失敗: ${escapeHtml(error.message)}</p>`;
    return;
  }
  if (!data || data.length === 0) {
    timeline.innerHTML = '<p class="empty">まだ投稿がありません。最初のつぶやきをどうぞ！</p>';
    return;
  }

  const { data: { user } } = await sb.auth.getUser();
  const myId = user?.id;

  timeline.innerHTML = data
    .map((p) => {
      const isMine = p.user_id === myId;
      return `
      <article class="post" data-id="${p.id}">
        <div class="post-header">
          <span class="post-author">${escapeHtml(p.author_email || "anonymous")}</span>
          <span>${formatDate(p.created_at)}</span>
        </div>
        <div class="post-content">${escapeHtml(p.content)}</div>
        ${isMine ? `<div style="text-align:right;margin-top:8px;">
          <button class="post-delete" data-del="${p.id}">削除</button>
        </div>` : ""}
      </article>`;
    })
    .join("");

  timeline.querySelectorAll("[data-del]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("この投稿を削除しますか？")) return;
      const id = btn.getAttribute("data-del");
      const { error } = await sb.from("posts").delete().eq("id", id);
      if (error) {
        alert("削除に失敗: " + error.message);
        return;
      }
      await loadTimeline();
    });
  });
}

// ---- ユーティリティ ----
function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString("ja-JP", { hour12: false });
}

// ---- セッション監視 ----
function applySession(session) {
  if (session?.user) {
    authSection.classList.add("hidden");
    appSection.classList.remove("hidden");
    userArea.classList.add("visible");
    userEmail.textContent = session.user.email;
    loadTimeline();
  } else {
    authSection.classList.remove("hidden");
    appSection.classList.add("hidden");
    userArea.classList.remove("visible");
    userEmail.textContent = "";
  }
}

(async () => {
  // 設定チェック
  if (!window.APP_CONFIG?.SUPABASE_URL || window.APP_CONFIG.SUPABASE_URL.includes("__")) {
    authMsg.textContent = "config.js が未設定です。README の手順に従って設定してください。";
    authMsg.className = "msg error";
    return;
  }
  const { data: { session } } = await sb.auth.getSession();
  applySession(session);
  sb.auth.onAuthStateChange((_event, session) => applySession(session));
})();
