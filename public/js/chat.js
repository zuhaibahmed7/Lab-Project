(function () {
  const bootstrapEl = document.getElementById("chatBootstrap");
  if (!bootstrapEl) return;

  const state = JSON.parse(bootstrapEl.textContent);
  const myId = Number(state.currentUser.id);
  let activeRoom = state.activeRoom;
  let onlineSet = new Set((state.onlineUserIds || []).map(Number));
  const seenMessageIds = new Set();
  const pendingClientIds = new Map();
  const unreadCounts = new Map();
  const typingUsers = new Map();

  for (const m of state.initialMessages || []) {
    if (m.id) seenMessageIds.add(Number(m.id));
  }

  const workspaceEl = document.getElementById("chatWorkspace");
  const wsStatusEl = document.getElementById("wsStatus");
  const messagesEl = document.getElementById("chatMessages");
  const composerEl = document.getElementById("chatComposer");
  const inputEl = document.getElementById("chatInput");
  const typingBarEl = document.getElementById("chatTypingBar");
  const threadTitleEl = document.getElementById("threadTitle");
  const threadSubtitleEl = document.getElementById("threadSubtitle");
  const threadProfileLinkEl = document.getElementById("threadProfileLink");
  const rosterFilterEl = document.getElementById("rosterFilterInput");
  const mobileRosterBtn = document.getElementById("mobileRosterBtn");

  let ws = null;
  let reconnectAttempts = 0;
  let reconnectTimer = null;
  let typingDebounceTimer = null;
  let isCurrentlyTyping = false;

  function formatExactTimestamp(isoStr) {
    try {
      return new Date(isoStr).toLocaleString([], {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return "";
    }
  }

  function hydrateExistingTimestamps() {
    document.querySelectorAll(".chat-msg-time[datetime]").forEach(function (el) {
      const iso = el.getAttribute("datetime");
      if (!iso) return;
      el.textContent = formatExactTimestamp(iso);
      el.title = iso;
    });
  }

  function setStatus(label, statusKey) {
    if (!wsStatusEl) return;
    wsStatusEl.textContent = label;
    wsStatusEl.setAttribute("data-state", statusKey);
  }

  function scrollToBottom() {
    if (!messagesEl) return;
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function clearEmptyState() {
    const empty = document.getElementById("chatEmptyState");
    if (empty) empty.remove();
  }

  function createEmptyState() {
    const wrap = document.createElement("div");
    wrap.className = "chat-empty-state";
    wrap.id = "chatEmptyState";

    const h3 = document.createElement("h3");
    h3.textContent = "Start the conversation";
    const p = document.createElement("p");
    p.textContent = "Messages sent here are delivered in real time and saved for everyone in this thread.";
    wrap.appendChild(h3);
    wrap.appendChild(p);
    return wrap;
  }

  function buildMessageNode(m) {
    const mine = Number(m.sender_id) === myId;
    const senderOnline = onlineSet.has(Number(m.sender_id));
    const row = document.createElement("div");
    row.className = "chat-msg " + (mine ? "mine" : "theirs");
    if (m.id) row.setAttribute("data-msg-id", String(m.id));
    if (m.clientMsgId) row.setAttribute("data-client-msg-id", String(m.clientMsgId));

    const avatarWrap = document.createElement("div");
    avatarWrap.className = "chat-msg-avatar-wrap";
    avatarWrap.setAttribute("aria-hidden", "true");

    const avatar = document.createElement("div");
    avatar.className = "chat-msg-avatar";
    avatar.textContent = String(m.sender_name || "A").charAt(0).toUpperCase();

    const dot = document.createElement("span");
    dot.className = "presence-dot " + (senderOnline ? "online" : "offline");
    dot.setAttribute("data-presence-user", String(m.sender_id));
    dot.title = senderOnline ? "Online" : "Offline";

    avatarWrap.appendChild(avatar);
    avatarWrap.appendChild(dot);

    const content = document.createElement("div");
    content.className = "chat-msg-content";

    const meta = document.createElement("div");
    meta.className = "chat-msg-meta";

    const author = document.createElement("span");
    author.className = "chat-msg-author";
    author.textContent = m.sender_name || "Alumnus";

    const time = document.createElement("time");
    time.className = "chat-msg-time";
    if (m.created_at) {
      time.setAttribute("datetime", m.created_at);
      time.title = m.created_at;
    }
    time.textContent = formatExactTimestamp(m.created_at);

    meta.appendChild(author);
    meta.appendChild(time);

    const bubble = document.createElement("div");
    bubble.className = "chat-msg-bubble";
    bubble.textContent = m.body;

    content.appendChild(meta);
    content.appendChild(bubble);
    row.appendChild(avatarWrap);
    row.appendChild(content);
    return row;
  }

  function renderFullHistory(roomKey, messages) {
    if (roomKey !== activeRoom || !messagesEl) return;
    seenMessageIds.clear();
    pendingClientIds.clear();
    messagesEl.innerHTML = "";

    if (!messages || !messages.length) {
      messagesEl.appendChild(createEmptyState());
      return;
    }

    const frag = document.createDocumentFragment();
    for (const m of messages) {
      if (m.id) seenMessageIds.add(Number(m.id));
      frag.appendChild(buildMessageNode(m));
    }
    messagesEl.appendChild(frag);
    scrollToBottom();
  }

  function appendMessage(m, clientMsgId) {
    if (!messagesEl) return;
    if (m.id && seenMessageIds.has(Number(m.id))) return;

    if (clientMsgId && pendingClientIds.has(clientMsgId)) {
      const pendingNode = pendingClientIds.get(clientMsgId);
      pendingClientIds.delete(clientMsgId);
      if (m.id) seenMessageIds.add(Number(m.id));
      if (pendingNode && pendingNode.parentNode) {
        pendingNode.replaceWith(buildMessageNode(m));
        scrollToBottom();
        return;
      }
    }

    if (m.id) seenMessageIds.add(Number(m.id));
    clearEmptyState();
    messagesEl.appendChild(buildMessageNode(m));
    scrollToBottom();
  }

  function updateRosterPreview(roomKey, message) {
    const previewEl = document.querySelector('[data-preview-for="' + CSS.escape(roomKey) + '"]');
    if (previewEl && message) {
      const firstName = String(message.sender_name || "").split(" ")[0];
      previewEl.textContent = firstName + ": " + message.body;
    }
  }

  function updateUnreadBadge(roomKey) {
    const count = unreadCounts.get(roomKey) || 0;
    const badge = document.querySelector('[data-unread-for="' + CSS.escape(roomKey) + '"]');
    if (!badge) return;
    badge.textContent = String(count);
    badge.classList.toggle("is-hidden", count <= 0);
  }

  function renderThreadPresenceSpan(online) {
    const pres = document.createElement("span");
    pres.id = "threadPresenceText";
    pres.className = "thread-presence " + (online ? "online" : "offline");
    pres.appendChild(document.createTextNode("· "));

    const dot = document.createElement("span");
    dot.className = "presence-inline-dot";
    dot.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.textContent = online ? "Online" : "Offline";

    pres.appendChild(dot);
    pres.appendChild(text);
    return pres;
  }

  function updatePresenceUI() {
    document.querySelectorAll("[data-presence-user]").forEach(function (dot) {
      const uid = Number(dot.getAttribute("data-presence-user"));
      const isOnline = onlineSet.has(uid);
      dot.classList.toggle("online", isOnline);
      dot.classList.toggle("offline", !isOnline);
      dot.title = isOnline ? "Online" : "Offline";
    });

    document.querySelectorAll("[data-presence-label]").forEach(function (label) {
      const uid = Number(label.getAttribute("data-presence-label"));
      const isOnline = onlineSet.has(uid);
      label.textContent = isOnline ? "Online" : "Offline";
      label.classList.toggle("online", isOnline);
      label.classList.toggle("offline", !isOnline);
    });

    const onlineCountEl = document.getElementById("onlinePeerCount");
    if (onlineCountEl && Array.isArray(state.peers)) {
      const count = state.peers.filter(function (p) {
        return onlineSet.has(Number(p.id));
      }).length;
      onlineCountEl.textContent = count + " online";
    }

    const activeBtn = document.querySelector('.roster-item[data-room-key="' + CSS.escape(activeRoom) + '"]');
    if (activeBtn && activeBtn.getAttribute("data-room-type") === "dm") {
      const peerId = Number(activeBtn.getAttribute("data-peer-id"));
      const online = onlineSet.has(peerId);
      const presenceSpan = document.getElementById("threadPresenceText");
      if (presenceSpan) {
        presenceSpan.replaceWith(renderThreadPresenceSpan(online));
      }
    }
  }

  function renderTypingIndicator() {
    if (!typingBarEl) return;
    const activeNames = [];
    for (const [uid, info] of typingUsers.entries()) {
      if (info.roomKey === activeRoom && uid !== myId) {
        activeNames.push(info.userName.split(" ")[0]);
      }
    }
    if (!activeNames.length) {
      typingBarEl.textContent = "";
    } else if (activeNames.length === 1) {
      typingBarEl.textContent = activeNames[0] + " is typing...";
    } else {
      typingBarEl.textContent = activeNames.join(", ") + " are typing...";
    }
  }

  function updateThreadHeaderFromButton(btn) {
    if (!btn) return;
    const roomType = btn.getAttribute("data-room-type");
    if (roomType === "channel") {
      const name = btn.getAttribute("data-room-name") || "Channel";
      const desc = btn.getAttribute("data-room-desc") || "";
      threadTitleEl.textContent = "# " + name;
      threadSubtitleEl.textContent = desc;
      if (threadProfileLinkEl) {
        threadProfileLinkEl.href = "/alumni";
        threadProfileLinkEl.textContent = "Browse Directory";
      }
      if (inputEl) inputEl.placeholder = "Message #" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    } else {
      const peerId = Number(btn.getAttribute("data-peer-id"));
      const peerName = btn.getAttribute("data-peer-name") || "Alumnus";
      const peerMeta = btn.getAttribute("data-peer-meta") || "";
      const online = onlineSet.has(peerId);

      threadTitleEl.textContent = peerName;
      threadSubtitleEl.innerHTML = "";
      threadSubtitleEl.appendChild(document.createTextNode(peerMeta + " "));
      threadSubtitleEl.appendChild(renderThreadPresenceSpan(online));

      if (threadProfileLinkEl) {
        threadProfileLinkEl.href = "/profile/" + peerId;
        threadProfileLinkEl.textContent = "View Profile";
      }
      if (inputEl) inputEl.placeholder = "Message " + peerName;
    }
  }

  async function switchRoom(nextRoomKey) {
    if (!nextRoomKey) return;
    activeRoom = nextRoomKey;
    unreadCounts.set(nextRoomKey, 0);
    updateUnreadBadge(nextRoomKey);
    typingUsers.clear();
    renderTypingIndicator();

    document.querySelectorAll(".roster-item").forEach(function (el) {
      const isMatch = el.getAttribute("data-room-key") === nextRoomKey;
      el.classList.toggle("active", isMatch);
      if (isMatch) updateThreadHeaderFromButton(el);
    });

    const url = new URL(window.location.href);
    url.searchParams.delete("user");
    url.searchParams.set("room", nextRoomKey);
    window.history.replaceState({}, "", url.toString());

    if (workspaceEl) workspaceEl.classList.remove("roster-open");

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "room:join", roomKey: nextRoomKey }));
    } else {
      try {
        const res = await fetch("/api/chat/messages?room=" + encodeURIComponent(nextRoomKey));
        if (res.ok) {
          const data = await res.json();
          renderFullHistory(nextRoomKey, data.messages);
        }
      } catch (err) {
        console.error("Failed to fetch room history:", err);
      }
    }
  }

  function connectWebSocket() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    const proto = window.location.protocol === "https:" ? "wss://" : "ws://";
    setStatus("Connecting", "connecting");
    ws = new WebSocket(proto + window.location.host + "/ws");

    ws.addEventListener("open", function () {
      reconnectAttempts = 0;
      setStatus("Live", "open");
      ws.send(JSON.stringify({ type: "room:join", roomKey: activeRoom }));
    });

    ws.addEventListener("message", function (event) {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      if (!data || typeof data !== "object") return;

      if (data.type === "presence:update") {
        onlineSet = new Set((data.onlineUserIds || []).map(Number));
        updatePresenceUI();
        return;
      }

      if (data.type === "history:sync") {
        renderFullHistory(data.roomKey, data.messages || []);
        return;
      }

      if (data.type === "message:new" && data.message) {
        updateRosterPreview(data.roomKey, data.message);
        if (data.roomKey === activeRoom) {
          appendMessage(data.message, data.clientMsgId);
        } else {
          unreadCounts.set(data.roomKey, (unreadCounts.get(data.roomKey) || 0) + 1);
          updateUnreadBadge(data.roomKey);
        }
        return;
      }

      if (data.type === "typing:update") {
        if (data.isTyping) {
          typingUsers.set(Number(data.userId), {
            roomKey: data.roomKey,
            userName: data.userName || "Someone",
          });
        } else {
          typingUsers.delete(Number(data.userId));
        }
        renderTypingIndicator();
      }
    });

    ws.addEventListener("close", function () {
      setStatus("Reconnecting", "closed");
      const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 10000);
      reconnectAttempts += 1;
      reconnectTimer = setTimeout(connectWebSocket, delay);
    });
  }

  function sendTypingSignal(isTyping) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: "typing", roomKey: activeRoom, isTyping }));
  }

  async function submitMessage() {
    if (!inputEl) return;
    const body = inputEl.value.trim();
    if (!body) return;

    const clientMsgId = "c_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
    const optimisticMsg = {
      id: null,
      clientMsgId,
      sender_id: myId,
      sender_name: state.currentUser.name,
      body,
      created_at: new Date().toISOString(),
    };

    inputEl.value = "";
    inputEl.style.height = "auto";
    if (isCurrentlyTyping) {
      isCurrentlyTyping = false;
      sendTypingSignal(false);
    }

    clearEmptyState();
    const optimisticNode = buildMessageNode(optimisticMsg);
    pendingClientIds.set(clientMsgId, optimisticNode);
    messagesEl.appendChild(optimisticNode);
    scrollToBottom();
    updateRosterPreview(activeRoom, optimisticMsg);

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "message:send",
          roomKey: activeRoom,
          body,
          clientMsgId,
        })
      );
    } else {
      try {
        const res = await fetch("/api/chat/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roomKey: activeRoom, body, clientMsgId }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.message) appendMessage(data.message, clientMsgId);
        }
      } catch (err) {
        console.error("Message send fallback failed:", err);
      }
    }
  }

  document.querySelectorAll(".roster-item").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const roomKey = btn.getAttribute("data-room-key");
      switchRoom(roomKey);
    });
  });

  const clearFilterBtn = document.getElementById("clearRosterFilterBtn");
  const resetPeerSearchBtn = document.getElementById("resetPeerSearchBtn");
  const peerSearchCountEl = document.getElementById("peerSearchCount");
  const peerEmptyStateEl = document.getElementById("peerEmptyState");
  const peerEmptyTextEl = document.getElementById("peerEmptyText");
  const totalPeersCount = document.querySelectorAll("#peerList .roster-item").length;

  function applyUserNameFilter() {
    if (!rosterFilterEl) return;
    const rawQuery = rosterFilterEl.value.trim();
    const q = rawQuery.toLowerCase();
    let visibleCount = 0;

    document.querySelectorAll("#peerList .roster-item").forEach(function (btn) {
      const peerName = (btn.getAttribute("data-peer-name") || "").toLowerCase();
      const matches = !q || peerName.includes(q);
      btn.parentElement.style.display = matches ? "" : "none";
      if (matches) visibleCount += 1;
    });

    if (clearFilterBtn) {
      clearFilterBtn.classList.toggle("is-hidden", !rawQuery);
    }

    if (peerSearchCountEl) {
      peerSearchCountEl.textContent = rawQuery
        ? visibleCount + " of " + totalPeersCount + " users"
        : totalPeersCount + " users";
    }

    if (peerEmptyStateEl) {
      peerEmptyStateEl.classList.toggle("is-hidden", visibleCount > 0);
      if (peerEmptyTextEl && rawQuery) {
        peerEmptyTextEl.textContent = 'No users matched "' + rawQuery + '".';
      }
    }

    if (rawQuery && workspaceEl && window.innerWidth <= 820) {
      workspaceEl.classList.add("roster-open");
    }
  }

  function clearUserNameFilter() {
    if (!rosterFilterEl) return;
    rosterFilterEl.value = "";
    applyUserNameFilter();
    rosterFilterEl.focus();
  }

  if (rosterFilterEl) {
    rosterFilterEl.addEventListener("input", applyUserNameFilter);
  }
  if (clearFilterBtn) {
    clearFilterBtn.addEventListener("click", clearUserNameFilter);
  }
  if (resetPeerSearchBtn) {
    resetPeerSearchBtn.addEventListener("click", clearUserNameFilter);
  }

  if (mobileRosterBtn && workspaceEl) {
    mobileRosterBtn.addEventListener("click", function () {
      workspaceEl.classList.toggle("roster-open");
    });
  }

  if (composerEl) {
    composerEl.addEventListener("submit", function (e) {
      e.preventDefault();
      submitMessage();
    });
  }

  if (inputEl) {
    inputEl.addEventListener("input", function () {
      inputEl.style.height = "auto";
      inputEl.style.height = Math.min(inputEl.scrollHeight, 130) + "px";

      if (!isCurrentlyTyping && inputEl.value.trim().length > 0) {
        isCurrentlyTyping = true;
        sendTypingSignal(true);
      }
      if (typingDebounceTimer) clearTimeout(typingDebounceTimer);
      typingDebounceTimer = setTimeout(function () {
        if (isCurrentlyTyping) {
          isCurrentlyTyping = false;
          sendTypingSignal(false);
        }
      }, 1500);
    });

    inputEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        submitMessage();
      }
    });
  }

  hydrateExistingTimestamps();
  scrollToBottom();
  updatePresenceUI();
  connectWebSocket();
})();
