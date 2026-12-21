/* =========================
   Storage Keys & Helpers
   ========================= */

const LOCAL_USERS_KEY = "ozoneSpeaks_test_users";
const CURRENT_USER_KEY = "ozoneSpeaks_current_user";
const CUSTOM_POSTS_KEY = "ozoneSpeaks_custom_posts";
const INTERACTIONS_KEY = "ozoneSpeaks_interactions";

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function getLocalUsers() {
  return readJSON(LOCAL_USERS_KEY, []);
}

function saveLocalUsers(users) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

function getCurrentUser() {
  const session = readJSON(CURRENT_USER_KEY, null);
  if (!session) return null;
  const fullUser = getLocalUsers().find((u) => u.id === session.id);
  return fullUser || session;
}

function getCustomPosts() {
  return readJSON(CUSTOM_POSTS_KEY, []);
}

function saveCustomPosts(list) {
  localStorage.setItem(CUSTOM_POSTS_KEY, JSON.stringify(list));
}

function getInteractions() {
  return readJSON(INTERACTIONS_KEY, {});
}

function saveInteractions(data) {
  localStorage.setItem(INTERACTIONS_KEY, JSON.stringify(data));
}

/* =========================
   Default & Combined Posts
   ========================= */

const defaultPosts = [
  {
    id: 1,
    title: "Building Smooth Interactive Canvas Backgrounds",
    category: "tech",
    date: "Dec 18, 2026",
    readTime: "5 min read",
    author: "OzoneSpeaks",
    excerpt:
      "Learn how to create lightweight, mouse-reactive particle networks using vanilla HTML5 Canvas without hurting frame rates.",
    content: [
      "Interactive backgrounds give a website immediate personality without needing heavy video files or third-party animation libraries.",
      "The trick is keeping the particle count proportional to the screen area so mobile devices stay fast and smooth. By checking the distance between nearby particles and the cursor, you can draw subtle connecting lines that react in real time.",
      "Always wrap your animation loop in requestAnimationFrame and resize the canvas whenever the window dimensions change."
    ]
  },
  {
    id: 2,
    title: "Designing Accessible Dark & Light Themes",
    category: "design",
    date: "Dec 12, 2026",
    readTime: "4 min read",
    author: "OzoneSpeaks",
    excerpt:
      "A practical approach to CSS custom properties, contrast ratios, and glassmorphism that looks great in any lighting.",
    content: [
      "Supporting both dark and light modes doesn't require duplicating your stylesheet. With CSS variables defined on :root and overridden with a data-theme attribute, toggling themes takes just a single line of JavaScript.",
      "Pair semi-transparent surface colors with backdrop-filter: blur(12px) so your text remains crisp and readable even when sitting over animated backgrounds."
    ]
  },
  {
    id: 3,
    title: "Why CSS Grid Makes Responsive Layouts Effortless",
    category: "tech",
    date: "Dec 5, 2026",
    readTime: "3 min read",
    author: "OzoneSpeaks",
    excerpt:
      "Say goodbye to messy media queries for card layouts by combining repeat(), auto-fill, and minmax().",
    content: [
      "One of the most useful patterns in modern CSS is grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)).",
      "It automatically fits as many columns as there is room for on wide monitors and cleanly stacks into a single column on phones—zero extra breakpoints required."
    ]
  },
  {
    id: 4,
    title: "Keeping a Sustainable Writing Habit",
    category: "lifestyle",
    date: "Nov 28, 2026",
    readTime: "4 min read",
    author: "OzoneSpeaks",
    excerpt:
      "Small weekly routines that help you publish consistently without burning out.",
    content: [
      "The biggest hurdle to keeping a blog alive is aiming for perfection on every draft. Short, focused posts that answer one specific question are often more helpful than massive guides.",
      "Keep a running list of ideas throughout the week so you never have to stare at a blank page when it's time to write."
    ]
  }
];

function getAllPosts() {
  return [...getCustomPosts(), ...defaultPosts];
}

/* =========================
   Shared UI Elements
   ========================= */

const postGrid = document.getElementById("post-grid");
const filterButtons = document.querySelectorAll(".filter-btn");
const themeToggle = document.getElementById("theme-toggle");
const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");
const newsletterForm = document.getElementById("newsletter-form");
const formMessage = document.getElementById("form-message");
const yearSpan = document.getElementById("year");

const modal = document.getElementById("article-modal");
const modalBackdrop = document.getElementById("modal-backdrop");
const modalClose = document.getElementById("modal-close");
const modalTag = document.getElementById("modal-tag");
const modalTitle = document.getElementById("modal-title");
const modalMeta = document.getElementById("modal-meta");
const modalBody = document.getElementById("modal-body");

if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}

function updateNavForUser() {
  if (!navLinks) return;

  const user = getCurrentUser();
  ["user-account-link", "logout-btn"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });

  const authLinks = navLinks.querySelectorAll(
    'a[href="sign in.html"], a[href="login.html"]'
  );

  if (user) {
    authLinks.forEach((link) => {
      link.style.display = "none";
    });

    const accountLink = document.createElement("a");
    accountLink.id = "user-account-link";
    accountLink.href = "account.html";
    accountLink.style.color = "var(--accent)";
    accountLink.style.fontWeight = "600";
    accountLink.textContent = `${user.firstName || user.username} (Account)`;

    const logoutBtn = document.createElement("button");
    logoutBtn.id = "logout-btn";
    logoutBtn.className = "icon-btn";
    logoutBtn.textContent = "Log Out";
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem(CURRENT_USER_KEY);
      window.location.href = "index.html";
    });

    navLinks.insertBefore(accountLink, themeToggle || null);
    navLinks.insertBefore(logoutBtn, themeToggle || null);
  } else {
    authLinks.forEach((link) => {
      link.style.display = "";
    });
  }
}

/* =========================
   Blog Feed & View-Only Gating
   ========================= */

function renderPosts(category = "all") {
  if (!postGrid) return;

  const allPosts = getAllPosts();
  const filtered =
    category === "all"
      ? allPosts
      : allPosts.filter((post) => post.category === category);

  const interactions = getInteractions();

  postGrid.innerHTML = filtered
    .map((post) => {
      const postData = interactions[post.id] || { likes: [], comments: [] };
      const authorLabel = post.author ? ` • By ${post.author}` : "";
      return `
      <article class="post-card glass-card" data-id="${post.id}">
        <div>
          <span class="post-tag">${post.category}</span>
          <h3>${post.title}</h3>
          <p class="post-meta">${post.date} • ${post.readTime}${authorLabel}</p>
          <p class="post-excerpt">${post.excerpt}</p>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
          <span class="read-more">Read article →</span>
          <span class="post-meta" style="margin:0;">❤️ ${postData.likes.length} • 💬 ${postData.comments.length}</span>
        </div>
      </article>
    `;
    })
    .join("");

  document.querySelectorAll(".post-card").forEach((card) => {
    card.addEventListener("click", () => openModal(Number(card.dataset.id)));
  });
}

if (filterButtons.length > 0 && postGrid) {
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderPosts(btn.dataset.category);
    });
  });
}

function renderModalInteractions(post) {
  const user = getCurrentUser();
  const interactions = getInteractions();
  const postData = interactions[post.id] || { likes: [], comments: [] };
  const isLiked = user ? postData.likes.includes(user.id) : false;

  const container = document.createElement("div");
  container.className = "modal-interactions";

  const bar = document.createElement("div");
  bar.className = "interaction-bar";

  const likeBtn = document.createElement("button");
  likeBtn.type = "button";
  likeBtn.className = `interaction-btn${isLiked ? " liked" : ""}`;
  likeBtn.textContent = `❤️ Like (${postData.likes.length})`;

  const shareBtn = document.createElement("button");
  shareBtn.type = "button";
  shareBtn.className = "interaction-btn";
  shareBtn.textContent = "🔗 Share";

  const feedback = document.createElement("p");
  feedback.className = "auth-feedback";

  const gateNotice = document.createElement("div");
  gateNotice.className = "auth-gate-notice";
  gateNotice.innerHTML =
    'Viewing in read-only mode. <a href="login.html">Log in</a> or <a href="sign in.html">create an account</a> to like, comment, or share.';

  likeBtn.addEventListener("click", () => {
    if (!user) {
      feedback.textContent = "Please log in or sign up to like articles.";
      return;
    }
    const latest = getInteractions();
    const entry = latest[post.id] || { likes: [], comments: [] };
    if (entry.likes.includes(user.id)) {
      entry.likes = entry.likes.filter((id) => id !== user.id);
    } else {
      entry.likes.push(user.id);
    }
    latest[post.id] = entry;
    saveInteractions(latest);
    renderPosts(
      document.querySelector(".filter-btn.active")?.dataset.category || "all"
    );
    openModal(post.id);
  });

  shareBtn.addEventListener("click", async () => {
    if (!user) {
      feedback.textContent = "Please log in or sign up to share articles.";
      return;
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}#post-${post.id}`;
    try {
      await navigator.clipboard.writeText(`${post.title} — ${shareUrl}`);
      feedback.textContent = "Article link copied to clipboard!";
    } catch {
      feedback.textContent = `Share this link: ${shareUrl}`;
    }
  });

  bar.appendChild(likeBtn);
  bar.appendChild(shareBtn);
  container.appendChild(bar);
  container.appendChild(feedback);

  if (!user) {
    container.appendChild(gateNotice);
  } else {
    const commentForm = document.createElement("form");
    commentForm.className = "comment-form";

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Write a comment...";
    input.required = true;

    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "btn-primary btn-small";
    submit.textContent = "Comment";

    commentForm.appendChild(input);
    commentForm.appendChild(submit);

    commentForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;

      const latest = getInteractions();
      const entry = latest[post.id] || { likes: [], comments: [] };
      entry.comments.push({
        author: user.firstName || user.username,
        text,
        date: new Date().toLocaleDateString()
      });
      latest[post.id] = entry;
      saveInteractions(latest);
      renderPosts(
        document.querySelector(".filter-btn.active")?.dataset.category || "all"
      );
      openModal(post.id);
    });

    container.appendChild(commentForm);
  }

  const commentsList = document.createElement("div");
  commentsList.className = "comments-list";
  if (postData.comments.length === 0) {
    const empty = document.createElement("p");
    empty.style.color = "var(--text-muted)";
    empty.style.fontSize = "0.88rem";
    empty.textContent = "No comments yet.";
    commentsList.appendChild(empty);
  } else {
    postData.comments.forEach((c) => {
      const item = document.createElement("div");
      item.className = "comment-item";
      const authorEl = document.createElement("strong");
      authorEl.textContent = c.author;
      const textEl = document.createTextNode(c.text);
      const dateEl = document.createElement("small");
      dateEl.textContent = c.date;
      item.appendChild(authorEl);
      item.appendChild(textEl);
      item.appendChild(dateEl);
      commentsList.appendChild(item);
    });
  }

  container.appendChild(commentsList);
  return container;
}

function openModal(id) {
  if (!modal || !modalTag || !modalTitle || !modalMeta || !modalBody) return;

  const post = getAllPosts().find((p) => p.id === id);
  if (!post) return;

  modalTag.textContent = post.category;
  modalTitle.textContent = post.title;
  const authorLabel = post.author ? ` • By ${post.author}` : "";
  modalMeta.textContent = `${post.date} • ${post.readTime}${authorLabel}`;

  modalBody.innerHTML = "";
  post.content.forEach((paragraph) => {
    const p = document.createElement("p");
    p.textContent = paragraph;
    modalBody.appendChild(p);
  });
  modalBody.appendChild(renderModalInteractions(post));

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

if (modalClose) modalClose.addEventListener("click", closeModal);
if (modalBackdrop) modalBackdrop.addEventListener("click", closeModal);
if (modal) {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const html = document.documentElement;
    const isDark = html.getAttribute("data-theme") === "dark";
    html.setAttribute("data-theme", isDark ? "light" : "dark");
    themeToggle.textContent = isDark ? "🌙" : "☀️";
  });
}

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("show");
  });
}

if (navLinks) {
  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => navLinks.classList.remove("show"));
  });
}

if (newsletterForm) {
  newsletterForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) {
      if (formMessage) {
        formMessage.textContent =
          "Please log in or create an account to subscribe.";
      }
      return;
    }
    const emailInput = document.getElementById("email-input");
    const email = emailInput ? emailInput.value.trim() : "";
    if (email && formMessage) {
      formMessage.textContent = `Thanks for subscribing, ${email}!`;
      newsletterForm.reset();
    }
  });
}

renderPosts();

/* =========================
   Sign In & Login Handlers
   ========================= */

const signInForm = document.getElementById("signin-form");
const authFeedback = document.getElementById("auth-feedback");
const passwordField = document.getElementById("password");
const passwordAgainField = document.getElementById("password-again");

const loginForm = document.getElementById("login-form");
const loginFeedback = document.getElementById("login-feedback");

if (passwordField && passwordAgainField && authFeedback) {
  const checkCaseSensitiveMatch = () => {
    if (!passwordAgainField.value) {
      authFeedback.textContent = "";
      return;
    }
    authFeedback.textContent =
      passwordField.value !== passwordAgainField.value
        ? "Passwords must match (including uppercase and lowercase letters)."
        : "";
  };
  passwordField.addEventListener("input", checkCaseSensitiveMatch);
  passwordAgainField.addEventListener("input", checkCaseSensitiveMatch);
}

if (signInForm) {
  signInForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const firstName = document.getElementById("first-name")?.value.trim() || "";
    const middleName = document.getElementById("middle-name")?.value.trim() || "";
    const lastName = document.getElementById("last-name")?.value.trim() || "";
    const dob = document.getElementById("dob")?.value || "";
    const username = document.getElementById("username")?.value.trim() || "";
    const password = passwordField?.value || "";
    const passwordAgain = passwordAgainField?.value || "";

    if (!firstName || !lastName || !dob || !username || !password || !passwordAgain) {
      if (authFeedback) {
        authFeedback.textContent = "Please fill in all compulsory (*) fields.";
      }
      return;
    }

    if (password.length < 8) {
      if (authFeedback) {
        authFeedback.textContent = "Password must be at least 8 characters long.";
      }
      return;
    }

    if (password !== passwordAgain) {
      if (authFeedback) {
        authFeedback.textContent =
          "Passwords do not match. Check uppercase and lowercase letters.";
      }
      return;
    }

    const users = getLocalUsers();
    const duplicate = users.some(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );
    if (duplicate) {
      if (authFeedback) {
        authFeedback.textContent = "That username already exists in local test storage.";
      }
      return;
    }

    const newUser = {
      id: Date.now(),
      firstName,
      middleName,
      lastName,
      dob,
      username,
      password, // Local testing only
      bio: "",
      avatar: "",
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveLocalUsers(users);

    if (authFeedback) {
      authFeedback.textContent = `Saved test account for "${username}" locally.`;
    }
    signInForm.reset();
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const username = document.getElementById("login-username")?.value.trim() || "";
    const password = document.getElementById("login-password")?.value || "";

    if (!username || !password) {
      if (loginFeedback) {
        loginFeedback.textContent = "Please enter both your username and password.";
      }
      return;
    }

    const matchedUser = getLocalUsers().find(
      (u) =>
        u.username.toLowerCase() === username.toLowerCase() &&
        u.password === password
    );

    if (!matchedUser) {
      if (loginFeedback) {
        loginFeedback.textContent = "Invalid username or password.";
      }
      return;
    }

    localStorage.setItem(
      CURRENT_USER_KEY,
      JSON.stringify({
        id: matchedUser.id,
        firstName: matchedUser.firstName,
        username: matchedUser.username
      })
    );

    if (loginFeedback) {
      loginFeedback.textContent = `Welcome back, ${matchedUser.firstName}! Redirecting...`;
    }

    setTimeout(() => {
      window.location.href = "index.html";
    }, 600);
  });
}

/* =========================
   Account Page (Profile & Create Blog)
   ========================= */

const profileForm = document.getElementById("profile-form");
const createPostForm = document.getElementById("create-post-form");
const avatarInput = document.getElementById("avatar-input");
const avatarPreview = document.getElementById("avatar-preview");
const removeAvatarBtn = document.getElementById("remove-avatar-btn");
const profileFeedback = document.getElementById("profile-feedback");
const postFeedback = document.getElementById("post-feedback");
const myPostsList = document.getElementById("my-posts-list");

if (profileForm && createPostForm) {
  const activeUser = getCurrentUser();
  if (!activeUser) {
    window.location.href = "login.html";
  } else {
    const firstInput = document.getElementById("profile-first-name");
    const middleInput = document.getElementById("profile-middle-name");
    const lastInput = document.getElementById("profile-last-name");
    const userInput = document.getElementById("profile-username");
    const bioInput = document.getElementById("profile-bio");

    const renderAvatar = (dataUrl, firstName, lastName) => {
      if (!avatarPreview) return;
      if (dataUrl) {
        avatarPreview.innerHTML = `<img src="${dataUrl}" alt="Profile picture" />`;
      } else {
        const initials = `${(firstName || "O")[0]}${(lastName || "S")[0]}`.toUpperCase();
        avatarPreview.innerHTML = `<span id="avatar-initials">${initials}</span>`;
      }
    };

    firstInput.value = activeUser.firstName || "";
    middleInput.value = activeUser.middleName || "";
    lastInput.value = activeUser.lastName || "";
    userInput.value = activeUser.username || "";
    bioInput.value = activeUser.bio || "";
    renderAvatar(activeUser.avatar, activeUser.firstName, activeUser.lastName);

    let pendingAvatar = activeUser.avatar || "";

    if (avatarInput) {
      avatarInput.addEventListener("change", () => {
        const file = avatarInput.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          pendingAvatar = String(reader.result || "");
          renderAvatar(pendingAvatar, firstInput.value, lastInput.value);
        };
        reader.readAsDataURL(file);
      });
    }

    if (removeAvatarBtn) {
      removeAvatarBtn.addEventListener("click", () => {
        pendingAvatar = "";
        if (avatarInput) avatarInput.value = "";
        renderAvatar("", firstInput.value, lastInput.value);
      });
    }

    profileForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const users = getLocalUsers();
      const idx = users.findIndex((u) => u.id === activeUser.id);
      if (idx === -1) return;

      const updatedFirst = firstInput.value.trim();
      const updatedMiddle = middleInput.value.trim();
      const updatedLast = lastInput.value.trim();
      const updatedUsername = userInput.value.trim();
      const updatedBio = bioInput.value.trim();

      const taken = users.some(
        (u) =>
          u.id !== activeUser.id &&
          u.username.toLowerCase() === updatedUsername.toLowerCase()
      );
      if (taken) {
        if (profileFeedback) {
          profileFeedback.textContent = "That username is already taken.";
        }
        return;
      }

      users[idx] = {
        ...users[idx],
        firstName: updatedFirst,
        middleName: updatedMiddle,
        lastName: updatedLast,
        username: updatedUsername,
        bio: updatedBio,
        avatar: pendingAvatar
      };
      saveLocalUsers(users);

      localStorage.setItem(
        CURRENT_USER_KEY,
        JSON.stringify({
          id: users[idx].id,
          firstName: users[idx].firstName,
          username: users[idx].username
        })
      );

      if (profileFeedback) {
        profileFeedback.textContent = "Profile saved!";
      }
      updateNavForUser();
    });

    const renderMyPosts = () => {
      if (!myPostsList) return;
      const mine = getCustomPosts().filter((p) => p.authorId === activeUser.id);
      if (mine.length === 0) {
        myPostsList.innerHTML =
          '<p style="color:var(--text-muted); font-size:0.9rem;">You have not published any posts yet.</p>';
        return;
      }

      myPostsList.innerHTML = "";
      mine.forEach((p) => {
        const row = document.createElement("div");
        row.className = "my-post-item";

        const info = document.createElement("div");
        const titleEl = document.createElement("strong");
        titleEl.textContent = p.title;
        const metaEl = document.createElement("small");
        metaEl.textContent = `${p.category.toUpperCase()} • ${p.date}`;
        info.appendChild(titleEl);
        info.appendChild(metaEl);

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "icon-btn";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", () => {
          saveCustomPosts(getCustomPosts().filter((item) => item.id !== p.id));
          renderMyPosts();
        });

        row.appendChild(info);
        row.appendChild(delBtn);
        myPostsList.appendChild(row);
      });
    };

    renderMyPosts();

    createPostForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("post-title-input")?.value.trim() || "";
      const category = document.getElementById("post-category-input")?.value || "tech";
      const excerpt = document.getElementById("post-excerpt-input")?.value.trim() || "";
      const rawContent = document.getElementById("post-content-input")?.value.trim() || "";

      if (!title || !excerpt || !rawContent) {
        if (postFeedback) postFeedback.textContent = "Please fill in all required fields.";
        return;
      }

      const paragraphs = rawContent
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

      const wordCount = rawContent.split(/\s+/).filter(Boolean).length;
      const readTime = `${Math.max(1, Math.ceil(wordCount / 200))} min read`;

      const currentLatest = getCurrentUser() || activeUser;
      const newPost = {
        id: Date.now(),
        title,
        category,
        date: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric"
        }),
        readTime,
        author: currentLatest.firstName || currentLatest.username,
        authorId: currentLatest.id,
        excerpt,
        content: paragraphs.length > 0 ? paragraphs : [rawContent]
      };

      const postsList = getCustomPosts();
      postsList.unshift(newPost);
      saveCustomPosts(postsList);

      if (postFeedback) {
        postFeedback.textContent = "Post published! It is now live on the home page.";
      }
      createPostForm.reset();
      renderMyPosts();
    });
  }
}

updateNavForUser();

/* =========================
   Interactive Particle Canvas
   ========================= */

const canvas = document.getElementById("bg-canvas");
const ctx = canvas ? canvas.getContext("2d") : null;

let width, height, particles;
const mouse = { x: null, y: null, radius: 140 };

if (canvas && ctx) {
  window.addEventListener("mousemove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  window.addEventListener("mouseleave", () => {
    mouse.x = null;
    mouse.y = null;
  });

  window.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length > 0) {
        mouse.x = e.touches[0].clientX;
        mouse.y = e.touches[0].clientY;
      }
    },
    { passive: true }
  );

  window.addEventListener("touchend", () => {
    mouse.x = null;
    mouse.y = null;
  });

  class Particle {
    constructor() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.7;
      this.vy = (Math.random() - 0.5) * 0.7;
      this.size = Math.random() * 2.2 + 1.2;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;

      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;

      if (mouse.x !== null && mouse.y !== null) {
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const dist = Math.hypot(dx, dy);

        if (dist < mouse.radius && dist > 0) {
          const force = (mouse.radius - dist) / mouse.radius;
          this.x += (dx / dist) * force * 2.2;
          this.y += (dy / dist) * force * 2.2;
        }
      }
    }

    draw(color) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function initCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;

    const count = Math.min(90, Math.floor((width * height) / 14000));
    particles = Array.from({ length: count }, () => new Particle());
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const dotColor = isDark ? "rgba(56, 189, 248, 0.75)" : "rgba(2, 132, 199, 0.65)";
    const lineRGB = isDark ? "56, 189, 248" : "2, 132, 199";

    for (let i = 0; i < particles.length; i++) {
      const p1 = particles[i];
      p1.update();
      p1.draw(dotColor);

      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);

        if (dist < 120) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(${lineRGB}, ${0.22 * (1 - dist / 120)})`;
          ctx.lineWidth = 1;
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(animate);
  }

  window.addEventListener("resize", initCanvas);
  initCanvas();
  animate();
}