const tg = window.Telegram.WebApp;
tg.expand();
tg.enableClosingConfirmation();

// === ИДЕНТИФИКАЦИЯ ===
let myId = tg.initDataUnsafe?.user?.id || Math.floor(Math.random() * 1000000);
let partnerId = localStorage.getItem('partner_id') || null;
let partnerOnline = false;
let callSent = false;

// Кто сказал "я тебя люблю" (для кормления питомца)
let loveFromUser = false;
let loveFromPartner = false;

// === НАСТРОЙКИ ПОЛОВИНКИ ===
let partnerSettings = JSON.parse(localStorage.getItem('partner_settings') || JSON.stringify({
    name: 'Моя половинка',
    heart: '❤️',
    buttonColor: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%)'
}));

// === НАСТРОЙКИ ПИТОМЦА ===
let petSettings = JSON.parse(localStorage.getItem('pet_settings') || JSON.stringify({
    name: 'Пушистик',
    type: '🐱',
    hunger: 30
}));

// Сообщения и галерея
let messages = JSON.parse(localStorage.getItem('chat_messages') || '[]');
let gallery = JSON.parse(localStorage.getItem('gallery_photos') || '[]');

localStorage.setItem('my_id', myId);

// Загружаем статус "любви" для питомца
function loadLoveStatus() {
    const saved = localStorage.getItem('love_status');
    if (saved) {
        const data = JSON.parse(saved);
        loveFromUser = data.user === myId;
        loveFromPartner = data.partner === partnerId;
    }
}

function saveLoveStatus() {
    localStorage.setItem('love_status', JSON.stringify({
        user: loveFromUser ? myId : null,
        partner: loveFromPartner ? partnerId : null
    }));
}

// Приветствие
if (messages.length === 0) {
    messages.push({
        text: '💕 Привет! Это ваш общий чат. У вас появился питомец! Кормите его вместе, говоря "Я тебя люблю"!',
        type: 'bot',
        time: new Date().toLocaleTimeString()
    });
}

loadLoveStatus();

// === СОХРАНЕНИЕ ===
function save() {
    localStorage.setItem('chat_messages', JSON.stringify(messages));
    localStorage.setItem('gallery_photos', JSON.stringify(gallery));
    localStorage.setItem('partner_id', partnerId);
    localStorage.setItem('partner_settings', JSON.stringify(partnerSettings));
    localStorage.setItem('pet_settings', JSON.stringify(petSettings));
    saveLoveStatus();
}

// === ОТРИСОВКА СООБЩЕНИЙ ===
function renderMessages() {
    const container = document.getElementById('messages-container');
    if (!container) return;
    
    container.innerHTML = messages.map(msg => `
        <div class="message ${msg.type}">
            <div>${escapeHtml(msg.text)}</div>
            <div class="message-time">${msg.time}</div>
        </div>
    `).join('');
    container.scrollTop = container.scrollHeight;
}

function escapeHtml(str) {
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// === ПИТОМЕЦ: ОБНОВЛЕНИЕ ИНТЕРФЕЙСА ===
function updatePetUI() {
    const petEmoji = document.getElementById('pet-emoji');
    const petNameDisplay = document.getElementById('pet-name-display');
    const hungerFill = document.getElementById('hunger-fill');
    const hungerPercent = document.getElementById('hunger-percent');
    const petStatus = document.getElementById('pet-status');
    
    if (petEmoji) petEmoji.textContent = petSettings.type;
    if (petNameDisplay) petNameDisplay.textContent = petSettings.name;
    
    const hunger = petSettings.hunger;
    if (hungerFill) hungerFill.style.width = hunger + '%';
    if (hungerPercent) hungerPercent.textContent = hunger + '%';
    
    if (petStatus) {
        if (hunger >= 100) {
            petStatus.innerHTML = '🎉 СЫТЫЙ И СЧАСТЛИВЫЙ! 🎉';
            petStatus.style.color = '#4caf50';
        } else if (hunger >= 50) {
            petStatus.innerHTML = '😊 Нормально, но хочет кушать';
            petStatus.style.color = '#ff9800';
        } else if (hunger >= 20) {
            petStatus.innerHTML = '😟 Немного голодный... Покормите!';
            petStatus.style.color = '#ff6b6b';
        } else {
            petStatus.innerHTML = '😭 ОЧЕНЬ ГОЛОДНЫЙ! Скажите "Я тебя люблю"!';
            petStatus.style.color = '#ff0000';
        }
    }
}

// === ПОКОРМИТЬ ПИТОМЦА (проверяем кто сказал "люблю") ===
function tryToFeedPet() {
    const bothLove = loveFromUser && loveFromPartner;
    const oneLove = loveFromUser || loveFromPartner;
    
    if (bothLove) {
        // Оба сказали "я тебя люблю" - питомец сыт на 100%
        petSettings.hunger = Math.min(100, petSettings.hunger + 70);
        save();
        updatePetUI();
        
        // Анимация счастья
        const petAvatar = document.getElementById('pet-avatar');
        if (petAvatar) {
            petAvatar.style.animation = 'none';
            setTimeout(() => { petAvatar.style.animation = 'bounce 2s ease infinite'; }, 10);
        }
        
        // Сообщение в чат
        messages.push({
            text: `🐾 ${petSettings.name}得到了双倍的爱！现在完全饱了！${petSettings.type} ❤️❤️`,
            type: 'bot',
            time: new Date().toLocaleTimeString()
        });
        renderMessages();
        save();
        
        tg.showPopup({
            title: '🎉 Питомец сыт!',
            message: `${partnerSettings.name} и вы вместе сказали "Я тебя люблю"! ${petSettings.name} счастлив!`,
            buttons: [{type: 'ok'}]
        });
        
        // Сбрасываем статус любви после кормления
        loveFromUser = false;
        loveFromPartner = false;
        saveLoveStatus();
        
    } else if (oneLove) {
        // Только один сказал - половина сытости
        petSettings.hunger = Math.min(100, petSettings.hunger + 35);
        save();
        updatePetUI();
        
        messages.push({
            text: `🐾 ${petSettings.name}得到了部分爱！还差一点就饱了。说"Я тебя люблю"在一起！${petSettings.type} 💗`,
            type: 'bot',
            time: new Date().toLocaleTimeString()
        });
        renderMessages();
        save();
        
        tg.showPopup({
            title: '🍕 Питомец покормлен наполовину',
            message: 'Кто-то один сказал "Я тебя люблю". Скажите вдвоём, чтобы питомец был полностью сыт!',
            buttons: [{type: 'ok'}]
        });
    } else {
        tg.showPopup({
            title: '😢 Питомец голоден',
            message: 'Никто ещё не сказал "Я тебя люблю". Напишите это в чат вдвоём!',
            buttons: [{type: 'ok'}]
        });
    }
}

// === ПОИГРАТЬ С ПИТОМЦЕМ ===
function playWithPet() {
    if (petSettings.hunger < 30) {
        tg.showPopup({
            title: '😢 Питомец голоден',
            message: `${petSettings.name} слишком голоден для игр. Покормите его сначала!`,
            buttons: [{type: 'ok'}]
        });
        return;
    }
    
    // Игра уменьшает голод немного
    petSettings.hunger = Math.max(0, petSettings.hunger - 5);
    save();
    updatePetUI();
    
    messages.push({
        text: `🎾 Вы поиграли с ${petSettings.name}! ${petSettings.type} весело провёл время! 🎉`,
        type: 'bot',
        time: new Date().toLocaleTimeString()
    });
    renderMessages();
    save();
    
    if (tg.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
}

// === ОБНОВЛЕНИЕ СТАТУСА СЕРДЕЧКА ПОЛОВИНКИ ===
function updateHeartStatus() {
    const heartBtn = document.getElementById('call-partner-btn');
    const heartIcon = document.getElementById('heart-icon');
    const heartText = document.getElementById('heart-text');
    const partnerNameDisplay = document.getElementById('partner-name-display');
    const partnerHeartDisplay = document.getElementById('partner-heart-display');
    
    if (partnerNameDisplay) partnerNameDisplay.textContent = partnerSettings.name;
    if (partnerHeartDisplay) partnerHeartDisplay.textContent = partnerSettings.heart;
    if (heartBtn) heartBtn.style.background = partnerSettings.buttonColor;
    
    if (!heartIcon || !heartText) return;
    
    if (!partnerId) {
        heartIcon.textContent = '🩶';
        heartText.textContent = 'Нет половинки';
        if (heartBtn) heartBtn.style.opacity = '0.6';
    } else if (partnerOnline) {
        heartIcon.textContent = partnerSettings.heart;
        heartText.textContent = `${partnerSettings.name} здесь! ❤️`;
        if (heartBtn) heartBtn.style.opacity = '1';
    } else if (callSent) {
        heartIcon.textContent = '💗';
        heartText.textContent = `${partnerSettings.name} в пути...`;
        if (heartBtn) heartBtn.style.opacity = '0.8';
    } else {
        heartIcon.textContent = '💔';
        heartText.textContent = `${partnerSettings.name} не в сети`;
        if (heartBtn) heartBtn.style.opacity = '0.8';
    }
}

// === ПОЗВАТЬ ПОЛОВИНКУ ===
function callPartner() {
    if (!partnerId) {
        tg.showPopup({
            title: '💕 Найди половинку',
            message: 'Отправь ссылку-приглашение своей половинке!',
            buttons: [{type: 'default', text: '📤 Отправить'}, {type: 'cancel', text: 'Отмена'}]
        }, (btnId) => {
            if (btnId === 'default') shareInviteLink();
        });
        return;
    }
    
    if (partnerOnline) {
        tg.showPopup({
            title: '❤️',
            message: `${partnerSettings.name} уже в чате!`,
            buttons: [{type: 'ok'}]
        });
        return;
    }
    
    callSent = true;
    updateHeartStatus();
    sendNotificationToPartner();
    
    tg.showPopup({
        title: '💌 Приглашение отправлено!',
        message: `Мы позвали ${partnerSettings.name}. Как зайдёт - увидишь ❤️`,
        buttons: [{type: 'ok'}]
    });
    
    setTimeout(() => {
        if (!partnerOnline) {
            tg.showPopup({
                title: '⏳',
                message: `${partnerSettings.name} пока не ответил(а). Попробуй позвать еще раз!`,
                buttons: [{type: 'ok'}]
            });
            callSent = false;
            updateHeartStatus();
        }
    }, 10000);
}

function sendNotificationToPartner() {
    console.log('Уведомление отправлено партнеру:', partnerId);
    setTimeout(() => {
        if (Math.random() > 0.5) {
            partnerOnline = true;
            callSent = false;
            updateHeartStatus();
            messages.push({text: `💕 ${partnerSettings.name} зашел(ла) в чат! ${partnerSettings.heart}`, type: 'bot', time: new Date().toLocaleTimeString()});
            renderMessages();
            save();
            tg.showPopup({title: '❤️', message: `${partnerSettings.name} здесь!`, buttons: [{type: 'ok'}]});
            if (tg.HapticFeedback) tg.HapticFeedback.impactOccurred('heavy');
        }
    }, 5000);
}

function shareInviteLink() {
    const botUsername = 'ваш_бот';
    const inviteLink = `https://t.me/${botUsername}?start=${myId}`;
    
    tg.showPopup({
        title: '💕 Пригласи половинку',
        message: `Отправь ссылку ${partnerSettings.name}:\n${inviteLink}`,
        buttons: [{type: 'default', text: '📋 Скопировать'}, {type: 'cancel', text: 'Отмена'}]
    }, (btnId) => {
        if (btnId === 'default') {
            navigator.clipboard.writeText(inviteLink);
            tg.showPopup({title: '✅', message: 'Ссылка скопирована!', buttons: [{type: 'ok'}]});
        }
    });
}

// === ОТПРАВКА СООБЩЕНИЯ И ПРОВЕРКА "ЛЮБВИ" ===
function sendMessage() {
    const input = document.getElementById('message-input');
    const text = input.value.trim();
    if (!text) return;
    
    // Проверяем, сказал ли пользователь "я тебя люблю"
    const lowerText = text.toLowerCase();
    if (lowerText.includes('я тебя люблю') || lowerText.includes('я тебя люблю') || lowerText === 'люблю') {
        loveFromUser = true;
        saveLoveStatus();
        tryToFeedPet(); // Пытаемся покормить после каждого "люблю"
        
        messages.push({
            text: `❤️ ${text} ❤️`,
            type: 'user',
            time: new Date().toLocaleTimeString()
        });
        
    } else {
        messages.push({text, type: 'user', time: new Date().toLocaleTimeString()});
    }
    
    save();
    renderMessages();
    input.value = '';
    
    // Обычный ответ бота
    setTimeout(() => {
        let reply = '';
        if (lowerText.includes('привет')) reply = `Привет, ${partnerSettings.name}! ${partnerSettings.heart}`;
        else if (lowerText.includes('как дела')) reply = `С тобой всегда отлично! А у тебя? 💗`;
        else if (lowerText.includes('пока')) reply = `Пока! Заходи ещё! 👋`;
        else if (!lowerText.includes('люблю')) reply = `${partnerSettings.heart} ${text} ${partnerSettings.heart}`;
        
        if (reply && !lowerText.includes('люблю')) {
            messages.push({text: reply, type: 'bot', time: new Date().toLocaleTimeString()});
            renderMessages();
            save();
        }
        
        if (tg.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
    }, 500);
}

// === ГАЛЕРЕЯ ===
function renderGallery() {
    const grid = document.getElementById('gallery-grid');
    if (!grid) return;
    
    if (gallery.length === 0) {
        grid.innerHTML = '<div class="empty-gallery">📷 Нет общих фото</div>';
        return;
    }
    grid.innerHTML = gallery.map(photo => `
        <div class="gallery-item">
            <img src="${photo.url}" onclick="viewPhoto('${photo.url}')">
            <button class="delete-btn" onclick="deletePhoto(${photo.id})">✕</button>
        </div>
    `).join('');
}

window.viewPhoto = function(url) {
    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:black;z-index:1000;display:flex;align-items:center;justify-content:center';
    modal.innerHTML = `<img src="${url}" style="max-width:90%;max-height:90%"><button style="position:absolute;top:20px;right:20px;background:rgba(255,255,255,0.2);color:white;border:none;width:44px;height:44px;border-radius:50%;font-size:24px;cursor:pointer" onclick="this.parentElement.remove()">✕</button>`;
    document.body.appendChild(modal);
};

window.deletePhoto = function(id) {
    if (confirm('Удалить фото?')) {
        gallery = gallery.filter(p => p.id !== id);
        save();
        renderGallery();
    }
};

function uploadPhoto() {
    document.getElementById('photo-input').click();
}

// === НАСТРОЙКИ ===
function loadSettingsToUI() {
    document.getElementById('partner-name-input').value = partnerSettings.name;
    document.getElementById('pet-name-input').value = petSettings.name;
    
    document.querySelectorAll('.heart-option').forEach(btn => {
        if (btn.dataset.heart === partnerSettings.heart) btn.classList.add('active');
        else btn.classList.remove('active');
    });
    
    document.querySelectorAll('.color-option').forEach(btn => {
        if (btn.dataset.color === partnerSettings.buttonColor) btn.classList.add('active');
        else btn.classList.remove('active');
    });
    
    document.querySelectorAll('.pet-type-option').forEach(btn => {
        if (btn.dataset.pet === petSettings.type) btn.classList.add('active');
        else btn.classList.remove('active');
    });
}

function saveSettings() {
    const newPartnerName = document.getElementById('partner-name-input').value.trim();
    if (newPartnerName) partnerSettings.name = newPartnerName;
    
    const newPetName = document.getElementById('pet-name-input').value.trim();
    if (newPetName) petSettings.name = newPetName;
    
    save();
    updateHeartStatus();
    updatePetUI();
    
    tg.showPopup({title: '✅', message: 'Настройки сохранены!', buttons: [{type: 'ok'}]});
}

function resetPartner() {
    tg.showPopup({
        title: '🔄 Сброс',
        message: 'Сбросить половинку? Данные чата останутся.',
        buttons: [{type: 'destructive', text: 'Сбросить'}, {type: 'cancel', text: 'Отмена'}]
    }, (btnId) => {
        if (btnId === 'destructive') {
            partnerId = null;
            partnerOnline = false;
            callSent = false;
            loveFromPartner = false;
            save();
            updateHeartStatus();
            tg.showPopup({title: '✅', message: 'Половинка сброшена!', buttons: [{type: 'ok'}]});
        }
    });
}

function resetPet() {
    tg.showPopup({
        title: '🔄 Сброс питомца',
        message: 'Сбросить питомца до начальных настроек?',
        buttons: [{type: 'destructive', text: 'Сбросить'}, {type: 'cancel', text: 'Отмена'}]
    }, (btnId) => {
        if (btnId === 'destructive') {
            petSettings = { name: 'Пушистик', type: '🐱', hunger: 30 };
            loveFromUser = false;
            loveFromPartner = false;
            save();
            updatePetUI();
            tg.showPopup({title: '✅', message: 'Питомец сброшен!', buttons: [{type: 'ok'}]});
        }
    });
}

// === ОБРАБОТЧИКИ ===
document.getElementById('send-btn')?.addEventListener('click', sendMessage);
document.getElementById('message-input')?.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });
document.getElementById('upload-photo-btn')?.addEventListener('click', uploadPhoto);
document.getElementById('feed-btn')?.addEventListener('click', tryToFeedPet);
document.getElementById('play-btn')?.addEventListener('click', playWithPet);
document.getElementById('photo-input')?.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
        gallery.push({id: Date.now(), url: ev.target.result, name: file.name});
        save();
        renderGallery();
        tg.showPopup({title: '📸', message: 'Фото добавлено в галерею!', buttons: [{type: 'ok'}]});
    };
    reader.readAsDataURL(file);
    this.value = '';
});

document.getElementById('call-partner-btn')?.addEventListener('click', () => {
    if (tg.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
    callPartner();
});

// Переключение вкладок
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab + '-tab').classList.add('active');
        if (btn.dataset.tab === 'settings') loadSettingsToUI();
        if (btn.dataset.tab === 'pet') updatePetUI();
    });
});

// Выбор сердечка
document.querySelectorAll('.heart-option').forEach(btn => {
    btn.addEventListener('click', () => {
        partnerSettings.heart = btn.dataset.heart;
        document.querySelectorAll('.heart-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        updateHeartStatus();
    });
});

// Выбор цвета
document.querySelectorAll('.color-option').forEach(btn => {
    btn.addEventListener('click', () => {
        partnerSettings.buttonColor = btn.dataset.color;
        document.querySelectorAll('.color-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        updateHeartStatus();
    });
});

// Выбор вида питомца
document.querySelectorAll('.pet-type-option').forEach(btn => {
    btn.addEventListener('click', () => {
        petSettings.type = btn.dataset.pet;
        document.querySelectorAll('.pet-type-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        updatePetUI();
    });
});

document.getElementById('save-settings-btn')?.addEventListener('click', saveSettings);
document.getElementById('reset-partner-btn')?.addEventListener('click', resetPartner);
document.getElementById('reset-pet-btn')?.addEventListener('click', resetPet);

// Эмуляция статуса онлайн половинки
setInterval(() => {
    if (partnerId) {
        const wasOnline = partnerOnline;
        partnerOnline = Math.random() > 0.7;
        if (wasOnline !== partnerOnline && partnerOnline) {
            updateHeartStatus();
            messages.push({text: `❤️ ${partnerSettings.name} зашел(ла) в чат! ❤️`, type: 'bot', time: new Date().toLocaleTimeString()});
            renderMessages();
            if (tg.HapticFeedback) tg.HapticFeedback.notificationOccurred('success');
            save();
        } else if (wasOnline !== partnerOnline) {
            updateHeartStatus();
        }
    }
}, 5000);

// Голод питомца со временем
setInterval(() => {
    if (petSettings.hunger > 0) {
        petSettings.hunger = Math.max(0, petSettings.hunger - 1);
        save();
        updatePetUI();
        if (petSettings.hunger < 20) {
            messages.push({text: `🐾 ${petSettings.name} голоден! Скажите "Я тебя люблю" вдвоём, чтобы покормить! ${petSettings.type}`, type: 'bot', time: new Date().toLocaleTimeString()});
            renderMessages();
        }
    }
}, 60000); // каждую минуту -1% голода

// Запуск
renderMessages();
renderGallery();
updateHeartStatus();
updatePetUI();
tg.ready();