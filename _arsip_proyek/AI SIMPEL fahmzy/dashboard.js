let attachedFileBase64 = null;
let attachedFileType = null;
let uploadedFileContent = null;
let currentChatHistory = [];
let recognition = null;
let isRecording = false;
let isImageMode = false;

window.onload = function() {
    const loggedUser = localStorage.getItem("gt_username") || "Player";
    document.getElementById("displayUsername").innerText = loggedUser;
    loadSavedChats();
};

function toggleSidebar() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");
    sidebar.classList.toggle("active");
    overlay.classList.toggle("active");
}

function toggleImageMode() {
    isImageMode = !isImageMode;
    const inputField = document.getElementById("userInput");
    const imgBtn = document.getElementById("imgModeBtn");
    
    if (isImageMode) {
        inputField.placeholder = "Mode Gambar Aktif: Ketik deskripsi visual...";
        imgBtn.style.color = "#ffeb3b";
    } else {
        inputField.placeholder = "Ketik pesan atau lampirkan file...";
        imgBtn.style.color = "";
    }
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    
    if (file.type.startsWith("image/")) {
        reader.onload = function(e) {
            attachedFileBase64 = e.target.result.split(',')[1];
            attachedFileType = file.type;
            uploadedFileContent = null;

            document.getElementById("attachmentPreview").style.display = "flex";
            document.getElementById("attachIcon").innerText = "image";
            document.getElementById("attachName").innerText = file.name;
        };
        reader.readAsDataURL(file);
    } else {
        reader.onload = function(e) {
            uploadedFileContent = e.target.result;
            attachedFileBase64 = null;
            attachedFileType = file.type;

            document.getElementById("attachmentPreview").style.display = "flex";
            document.getElementById("attachIcon").innerText = "description";
            document.getElementById("attachName").innerText = file.name;
        };
        reader.readAsText(file);
    }
}

function removeAttachment() {
    attachedFileBase64 = null;
    uploadedFileContent = null;
    attachedFileType = null;
    document.getElementById("fileInput").value = "";
    document.getElementById("attachmentPreview").style.display = "none";
}

function toggleVoiceRecognition() {
    const micBtn = document.getElementById("micBtn");
    
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        alert("Browser kamu tidak mendukung perekam suara.");
        return;
    }

    if (isRecording) {
        recognition.stop();
        isRecording = false;
        micBtn.classList.remove("recording-active");
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.interimResults = false;

    recognition.onstart = function() {
        isRecording = true;
        micBtn.classList.add("recording-active");
    };

    recognition.onresult = function(event) {
        const transcript = event.results[0][0].transcript;
        document.getElementById("userInput").value += " " + transcript;
    };

    recognition.onerror = function() {
        isRecording = false;
        micBtn.classList.remove("recording-active");
    };

    recognition.onend = function() {
        isRecording = false;
        micBtn.classList.remove("recording-active");
    };

    recognition.start();
}

async function handleUserSubmit(event) {
    event.preventDefault();
    const inputField = document.getElementById("userInput");
    const chatBox = document.getElementById("chatBox");
    const userText = inputField.value.trim();

    if (isImageMode) {
        if (!userText) return;

        const userBubble = document.createElement("div");
        userBubble.className = "message user-message";
        userBubble.innerHTML = `<div class="message-content"><p>${userText}</p></div>`;
        chatBox.appendChild(userBubble);

        inputField.value = "";
        chatBox.scrollTop = chatBox.scrollHeight;

        const botBubble = document.createElement("div");
        botBubble.className = "message ai-message";
        botBubble.innerHTML = `
            <div class="ai-icon"><span class="material-symbols-outlined">smart_toy</span></div>
            <div class="message-content">
                <p>Aset gambar berhasil dibuat untuk: <b>"${userText}"</b></p>
                <img src="https://image.pollinations.ai/prompt/${encodeURIComponent(userText)}" alt="Fahmzy Art" class="attached-img-render">
            </div>
        `;
        chatBox.appendChild(botBubble);
        
        isImageMode = false;
        document.getElementById("imgModeBtn").style.color = "";
        inputField.placeholder = "Ketik pesan atau lampirkan file...";
        chatBox.scrollTop = chatBox.scrollHeight;
        return;
    }

    if (!userText && !attachedFileBase64 && !uploadedFileContent) return;

    sendAndProcessMessage(userText, attachedFileBase64, uploadedFileContent, attachedFileType);
}

async function sendAndProcessMessage(userText, tempFile, tempDocText, tempMime) {
    const chatBox = document.getElementById("chatBox");

    let userHtml = `<p class="msg-text">${userText}</p>`;
    if (tempFile && tempMime && tempMime.startsWith("image/")) {
        userHtml += `<img src="data:${tempMime};base64,${tempFile}" class="attached-img-render">`;
    } else if (tempDocText) {
        userHtml += `<p style="font-size: 10px; color: #ffeb3b; margin-top: 4px;">[File Dokumen Dilampirkan]</p>`;
    }

    userHtml += `
        <div style="text-align: right; margin-top: 4px;">
            <button onclick="enableEditMessage(this)" style="background: transparent; border: none; color: #b0bec5; font-size: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 2px;" title="Edit Pesan">
                <span class="material-symbols-outlined" style="font-size: 12px;">edit</span> Edit
            </button>
        </div>
    `;

    const userBubble = document.createElement("div");
    userBubble.className = "message user-message";
    userBubble.innerHTML = `<div class="message-content">${userHtml}</div>`;
    chatBox.appendChild(userBubble);

    currentChatHistory.push({ role: "user", text: userText || "[File/Gambar Dilampirkan]" });

    let finalPromptText = userText ? userText : "Tolong jelaskan atau rangkum file ini secara detail.";
    if (tempDocText) {
        finalPromptText += `\n\n[Isi Dokumen]:\n${tempDocText}`;
    }

    removeAttachment();
    document.getElementById("userInput").value = "";
    chatBox.scrollTop = chatBox.scrollHeight;

    const loadingBubble = document.createElement("div");
    loadingBubble.className = "message ai-message";
    loadingBubble.id = "loadingMsg";
    loadingBubble.innerHTML = `
        <div class="ai-icon"><span class="material-symbols-outlined">smart_toy</span></div>
        <div class="message-content"><p><i>Fahmzy AI sedang memproses...</i></p></div>
    `;
    chatBox.appendChild(loadingBubble);
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        const modelChoice = "gemini-3.5-flash"; 
        
        let parts = [{ text: finalPromptText }];
        if (tempFile) {
            parts.push({
                inline_data: {
                    mime_type: tempMime,
                    data: tempFile
                }
            });
        }

        // MEMANGGIL BACKEND SENDIRI (AMAN, KUNCI TERSEMBUNYI DI SERVER)
        const response = await fetch('http://localhost:7700/api/chat', {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                modelChoice: modelChoice, 
                contents: [{ parts: parts }] 
            })
        });

        const data = await response.json();
        loadingBubble.remove();

        const botBubble = document.createElement("div");
        botBubble.className = "message ai-message";

        if (data.error) {
            botBubble.innerHTML = `
                <div class="ai-icon"><span class="material-symbols-outlined">error</span></div>
                <div class="message-content"><p>Pesan Sistem: ${data.error.message}</p></div>
            `;
        } else if (data.candidates && data.candidates[0].content) {
            let aiReply = data.candidates[0].content.parts[0].text;
            aiReply = aiReply.replace(/Gemini/gi, "Fahmzy AI").replace(/Google/gi, "Fahmzy");
            botBubble.innerHTML = `
                <div class="ai-icon"><span class="material-symbols-outlined">smart_toy</span></div>
                <div class="message-content"><p>${aiReply.replace(/\n/g, '<br>')}</p></div>
            `;
            currentChatHistory.push({ role: "model", text: aiReply });
            saveChatHistory();
        } else {
            botBubble.innerHTML = `
                <div class="ai-icon"><span class="material-symbols-outlined">warning</span></div>
                <div class="message-content"><p>Maaf, tidak ada respons yang valid dari server.</p></div>
            `;
        }

        chatBox.appendChild(botBubble);
    } catch (error) {
        console.error("API Error:", error);
        loadingBubble.remove();
        
        const errBubble = document.createElement("div");
        errBubble.className = "message ai-message";
        errBubble.innerHTML = `
            <div class="ai-icon"><span class="material-symbols-outlined">wifi_off</span></div>
            <div class="message-content"><p>Gagal terhubung ke server backend.</p></div>
        `;
        chatBox.appendChild(errBubble);
    }

    chatBox.scrollTop = chatBox.scrollHeight;
}

function enableEditMessage(btn) {
    const messageContentDiv = btn.closest('.message-content');
    const textParagraph = messageContentDiv.querySelector('.msg-text');
    if (!textParagraph) return;

    const currentText = textParagraph.innerText;

    messageContentDiv.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 6px;">
            <input type="text" class="edit-input-box" value="${currentText}" style="background: #120a06; border: 1px solid #ffeb3b; color: #fff; padding: 6px; border-radius: 4px; outline: none; font-size: 12px;">
            <div style="display: flex; gap: 6px; justify-content: flex-end;">
                <button onclick="cancelEdit(this, '${currentText.replace(/'/g, "\\'")}')" style="background: #5d4037; border: none; color: #ffccbc; padding: 4px 8px; border-radius: 4px; font-size: 10px; cursor: pointer;">Batal</button>
                <button onclick="submitEditedMessage(this)" style="background: #0d47a1; border: none; color: #fff; padding: 4px 8px; border-radius: 4px; font-size: 10px; cursor: pointer;">Kirim Ulang</button>
            </div>
        </div>
    `;
}

function cancelEdit(btn, originalText) {
    const messageContentDiv = btn.closest('.message-content');
    messageContentDiv.innerHTML = `
        <p class="msg-text">${originalText}</p>
        <div style="text-align: right; margin-top: 4px;">
            <button onclick="enableEditMessage(this)" style="background: transparent; border: none; color: #b0bec5; font-size: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 2px;" title="Edit Pesan">
                <span class="material-symbols-outlined" style="font-size: 12px;">edit</span> Edit
            </button>
        </div>
    `;
}

function submitEditedMessage(btn) {
    const messageContentDiv = btn.closest('.message-content');
    const inputField = messageContentDiv.querySelector('.edit-input-box');
    const newText = inputField.value.trim();

    if (!newText) return;
    sendAndProcessMessage(newText, null, null, null);
}

function getStorageKey() {
    const user = localStorage.getItem("gt_username") || "Player";
    return `fahmzy_chats_${user}`;
}

function saveChatHistory() {
    if (currentChatHistory.length === 0) return;
    const storageKey = getStorageKey();
    let saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    
    const title = currentChatHistory[0].text.substring(0, 20) || "Obrolan Baru";
    saved.unshift({ title: title, history: currentChatHistory });
    
    saved = saved.slice(0, 10);
    localStorage.setItem(storageKey, JSON.stringify(saved));
    loadSavedChats();
}

function loadSavedChats() {
    const listContainer = document.getElementById("chatHistoryList");
    const storageKey = getStorageKey();
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");

    listContainer.innerHTML = "";
    saved.forEach((item, index) => {
        const div = document.createElement("div");
        div.className = "recent-item";
        div.style.display = "flex";
        div.style.justifyContent = "space-between";
        div.style.alignItems = "center";
        
        div.innerHTML = `
            <div style="display: flex; align-items: center; gap: 8px; overflow: hidden; cursor: pointer; flex: 1;" onclick="loadSpecificChat(${index})">
                <span class="material-symbols-outlined" style="font-size: 16px;">chat_bubble</span>
                <span class="item-text" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${item.title}</span>
            </div>
            <button onclick="deleteSingleChat(event, ${index})" style="background: transparent; border: none; color: #ff5252; cursor: pointer; display: flex; align-items: center;" title="Hapus Chat Ini">
                <span class="material-symbols-outlined" style="font-size: 14px;">close</span>
            </button>
        `;
        listContainer.appendChild(div);
    });
}

function loadSpecificChat(index) {
    const storageKey = getStorageKey();
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (saved[index]) {
        currentChatHistory = saved[index].history;
        renderSelectedChat(currentChatHistory);
        toggleSidebar();
    }
}

function deleteSingleChat(event, index) {
    event.stopPropagation();
    const storageKey = getStorageKey();
    let saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    saved.splice(index, 1);
    localStorage.setItem(storageKey, JSON.stringify(saved));
    loadSavedChats();
}

function renderSelectedChat(history) {
    const chatBox = document.getElementById("chatBox");
    chatBox.innerHTML = "";
    
    history.forEach(msg => {
        const bubble = document.createElement("div");
        if (msg.role === "user") {
            bubble.className = "message user-message";
            bubble.innerHTML = `
                <div class="message-content">
                    <p class="msg-text">${msg.text}</p>
                    <div style="text-align: right; margin-top: 4px;">
                        <button onclick="enableEditMessage(this)" style="background: transparent; border: none; color: #b0bec5; font-size: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 2px;" title="Edit Pesan">
                            <span class="material-symbols-outlined" style="font-size: 12px;">edit</span> Edit
                        </button>
                    </div>
                </div>
            `;
        } else {
            bubble.className = "message ai-message";
            bubble.innerHTML = `
                <div class="ai-icon"><span class="material-symbols-outlined">smart_toy</span></div>
                <div class="message-content"><p>${msg.text.replace(/\n/g, '<br>')}</p></div>
            `;
        }
        chatBox.appendChild(bubble);
    });
}

function createNewChat() {
    currentChatHistory = [];
    const chatBox = document.getElementById("chatBox");
    chatBox.innerHTML = `
        <div class="message ai-message">
            <div class="ai-icon"><span class="material-symbols-outlined">smart_toy</span></div>
            <div class="message-content">
                <p>Memulai sesi obrolan baru. Silakan tanyakan sesuatu atau unggah file/gambar.</p>
            </div>
        </div>
    `;
    if (document.getElementById("sidebar").classList.contains("active")) {
        toggleSidebar();
    }
}

function handleLogout() {
    localStorage.removeItem("gt_username");
    window.location.href = "Index.html";
}
