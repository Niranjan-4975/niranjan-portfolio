(function () {
  "use strict";

  var cfg = window.PORTFOLIO_CONFIG || {};

  // ---- Email links (assembled here so the address is not plain text in the HTML) ----
  var emailUser = "niranjandungahu";
  var emailDomain = "gmail.com";
  document.querySelectorAll("[data-email]").forEach(function (a) {
    a.setAttribute("href", "mailto:" + emailUser + "@" + emailDomain);
  });

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ---- Remove screenshots that do not exist yet ----
  document.querySelectorAll("#shots img").forEach(function (img) {
    // The image may already have failed before this script ran, so check both cases.
    if (img.complete && img.naturalWidth === 0) { img.remove(); return; }
    img.addEventListener("error", function () { img.remove(); });
  });

  // ---- Live demo status (works only if the demo URL is https) ----
  var statusEl = document.getElementById("live-status");
  var liveLink = document.getElementById("live-link");
  if (liveLink && cfg.liveDemoUrl) liveLink.setAttribute("href", cfg.liveDemoUrl);
  if (statusEl && cfg.liveDemoUrl) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 4000);
    fetch(cfg.liveDemoUrl, { mode: "no-cors", signal: controller.signal, cache: "no-store" })
      .then(function () {
        statusEl.textContent = "● Demo server is online";
        statusEl.className = "status online";
      })
      .catch(function () {
        statusEl.textContent = "○ Demo server is offline right now. See the diagram and code above.";
        statusEl.className = "status offline";
      })
      .finally(function () { clearTimeout(timer); });
  } else if (statusEl) {
    statusEl.textContent = "";
  }

  // ---- AI assistant ----
  // Built-in answers: used for the suggested questions when the live assistant is offline.
  var FAQ = {
    built: "Niranjan has built a full-stack Grocery Store application (Spring Boot, Vue.js, PostgreSQL) that he self-hosts on a home Kubernetes (k3s) server, a JavaFX desktop app with SQLite for a village school (School Bank), and an Electricity Billing system as a training capstone (Spring Boot, Angular.js, Oracle).",
    work: "At HCLSoftware he tests a microservices-based enterprise ITSM platform (CMDB, Reconciliation and D2C modules): manual functional, API, security and performance testing, plus Selenium, TestNG and REST Assured automation in a Page Object Model framework, working in an Agile team with Jira. He wrote 20+ automation scripts, integrated Healenium (self-healing tests) and deployed its microservice on AWS with the DevOps team, and built an accessibility testing proof of concept with axe-core.",
    backend: "In Mar to Oct 2023 he built Java Spring Boot backend services for a supply chain application at HCLTech. Beyond that, his backend evidence is personal projects: the Grocery Store REST API (JWT security, PostgreSQL with JPA, WebSocket stock updates) and a training capstone. His current role is testing and automation, not backend development.",
    aws: "Not currently. He earned AWS Cloud Practitioner and Developer Associate in Sep 2023; both expired in Sep 2026, and so did Google Cloud Digital Leader. He holds the AWS Partner: Technical Accredited Training Badge (no expiry) and is preparing for new certifications.",
    roles: "Java and Spring Boot backend roles are his main focus. SDET and QA automation roles are also a strong fit, given his Selenium, TestNG and API testing experience."
  };
  var OFFLINE = "The live AI assistant is not available right now. Try one of the suggested questions, or use the Contact section to email Niranjan.";

  var log = document.getElementById("chat-log");
  var form = document.getElementById("chat-form");
  var input = document.getElementById("chat-input");
  var sendBtn = document.getElementById("chat-send");
  var chips = document.querySelectorAll(".chip");
  if (!log || !form) return;

  var history = [];
  var busy = false;

  function addMessage(role, text, extraClass) {
    var el = document.createElement("div");
    el.className = "msg " + (role === "user" ? "msg-user" : "msg-bot") + (extraClass ? " " + extraClass : "");
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  function setBusy(state) {
    busy = state;
    sendBtn.disabled = state;
    chips.forEach(function (c) { c.disabled = state; });
  }

  function callWorker(messages) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 20000);
    return fetch(cfg.workerUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: messages }),
      signal: controller.signal
    })
      .then(function (res) {
        if (!res.ok) throw new Error("bad status " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || typeof data.reply !== "string" || !data.reply) throw new Error("empty reply");
        return data.reply;
      })
      .finally(function () { clearTimeout(timer); });
  }

  function ask(question, faqId) {
    if (busy) return;
    question = String(question || "").trim().slice(0, 300);
    if (!question) return;

    setBusy(true);
    addMessage("user", question);
    history.push({ role: "user", content: question });
    var typing = addMessage("bot", "Thinking…", "msg-typing");

    function finish(reply) {
      typing.textContent = reply;
      typing.classList.remove("msg-typing");
      history.push({ role: "assistant", content: reply });
      log.scrollTop = log.scrollHeight;
      setBusy(false);
    }

    function fallback() {
      finish(faqId && FAQ[faqId] ? FAQ[faqId] : OFFLINE);
    }

    if (!cfg.workerUrl) { fallback(); return; }
    // Send only the last few turns, each trimmed to the Worker's per-message limit.
    var recent = history.slice(-6).map(function (m) {
      return { role: m.role, content: m.content.slice(0, 300) };
    });
    callWorker(recent).then(finish).catch(fallback);
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () { ask(chip.textContent, chip.getAttribute("data-faq")); });
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value;
    input.value = "";
    ask(q, null);
  });
})();
