const STORAGE_KEY = 'gpay_clone_javeriya_tx_v2';
const CORRECT_PIN = '1234';

const BANKS = {
  icici: {
    id: 'icici',
    name: 'ICICI Bank',
    upperName: 'ICICI BANK',
    shortAcc: '4821',
    display: 'ICICI Bank •••• 4821',
    masked: 'XXXX4821'
  },
  axis: {
    id: 'axis',
    name: 'Axis Bank',
    upperName: 'AXIS BANK',
    shortAcc: '7392',
    display: 'Axis Bank •••• 7392',
    masked: 'XXXX7392'
  }
};

const DEFAULT_TRANSACTIONS = [
  {
    id: 1,
    dateGroup: '25 Sept, 10:33 am',
    type: 'payment',
    amount: 500,
    paidDate: '25 Sept',
    fullDate: '25 Sept, 10:33 am',
    utr: '426819304512',
    bankDisplay: BANKS.icici.display
  },
  {
    id: 2,
    dateGroup: '5 Dec, 10:26 pm',
    type: 'payment',
    amount: 1000,
    paidDate: '5 Dec',
    fullDate: '5 Dec, 10:26 pm',
    utr: '434022189401',
    bankDisplay: BANKS.axis.display
  },
  {
    id: 3,
    dateGroup: null,
    type: 'rewards'
  },
  {
    id: 4,
    dateGroup: null,
    type: 'payment',
    amount: 500,
    paidDate: '5 Dec',
    fullDate: '5 Dec, 10:28 pm',
    utr: '434022190877',
    bankDisplay: BANKS.icici.display
  }
];

function loadTransactions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [...DEFAULT_TRANSACTIONS];
  } catch (e) {
    return [...DEFAULT_TRANSACTIONS];
  }
}

function saveTransactions(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    // WebView file:// storage unavailable; keep transactions in memory
  }
}

function formatINR(num) {
  return Number(num).toLocaleString('en-IN');
}

function generateUTR() {
  let utr = '43';
  for (let i = 0; i < 10; i++) {
    utr += Math.floor(Math.random() * 10);
  }
  return utr;
}

function getFormattedNow() {
  const now = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
  const day = now.getDate();
  const month = months[now.getMonth()];
  let hours = now.getHours();
  const mins = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12 || 12;

  return {
    shortDate: `${day} ${month}`,
    fullDate: `${day} ${month}, ${hours}:${mins} ${ampm}`,
    smsDate: `${String(day).padStart(2, '0')}-${month}-${String(now.getFullYear()).slice(-2)}`
  };
}

function initApp() {
  let transactions = loadTransactions();
  let selectedBankKey = 'icici';
  let pendingAmount = 0;
  let enteredPin = '';
  let toastTimer = null;

  const screens = {
    home: document.getElementById('screen-home'),
    chat: document.getElementById('screen-chat'),
    amount: document.getElementById('screen-amount'),
    pin: document.getElementById('screen-pin'),
    processing: document.getElementById('screen-processing'),
    success: document.getElementById('screen-success')
  };

  const timelineEl = document.getElementById('chat-timeline');
  const amountInput = document.getElementById('amount-input');
  const noteInput = document.getElementById('note-input');
  const bankOptionsEl = document.getElementById('bank-options');
  const btnProceedPin = document.getElementById('btn-proceed-pin');
  const pinDotsContainer = document.getElementById('pin-dots');
  const pinDots = document.querySelectorAll('#pin-dots .dot');
  const pinErrorEl = document.getElementById('pin-error');
  const debitToast = document.getElementById('debit-toast');
  const debitSender = document.getElementById('debit-sender');
  const debitToastBody = document.getElementById('debit-toast-body');
  const menuDropdown = document.getElementById('chat-menu-dropdown');
  const receiptModal = document.getElementById('receipt-modal');

  function showScreen(name) {
    Object.values(screens).forEach((el) => {
      if (el) el.classList.remove('active');
    });
    if (screens[name]) screens[name].classList.add('active');
  }

  function openReceiptModal(tx) {
    const amountEl = document.getElementById('modal-amount');
    const fromEl = document.getElementById('modal-from');
    const utrEl = document.getElementById('modal-utr');
    const dateEl = document.getElementById('modal-date');

    if (amountEl) amountEl.textContent = `₹${formatINR(tx.amount)}`;
    if (fromEl) fromEl.textContent = tx.bankDisplay || BANKS.icici.display;
    if (utrEl) utrEl.textContent = tx.utr;
    if (dateEl) dateEl.textContent = tx.fullDate;
    if (receiptModal) receiptModal.classList.remove('hidden');
  }

  function renderTimeline() {
    if (!timelineEl) return;
    timelineEl.innerHTML = '';

    transactions.forEach((tx) => {
      if (tx.dateGroup) {
        const divider = document.createElement('div');
        divider.className = 'date-divider';
        divider.textContent = tx.dateGroup;
        timelineEl.appendChild(divider);
      }

      if (tx.type === 'rewards') {
        const card = document.createElement('div');
        card.className = 'reward-card';
        card.innerHTML = `
          <div class="reward-head">You earned 2 rewards</div>
          <div class="reward-row">
            <div class="reward-left">
              <div class="reward-tile tile-orange">🏪</div>
              <span>Reward bazaar</span>
            </div>
            <span>&rsaquo;</span>
          </div>
          <div class="reward-row">
            <div class="reward-left">
              <div class="reward-tile tile-blue">✨</div>
              <span>Scratch card</span>
            </div>
            <span>&rsaquo;</span>
          </div>
        `;
        timelineEl.appendChild(card);
        return;
      }

      const card = document.createElement('div');
      card.className = 'tx-card';
      card.innerHTML = `
        <div class="tx-title">Payment to JAVERIYA</div>
        <div class="tx-amount">₹${formatINR(tx.amount)}</div>
        <div class="tx-footer">
          <span class="tx-status">
            <span class="paid-check">✓</span>
            <span>Paid • ${tx.paidDate}</span>
          </span>
          <span>&rsaquo;</span>
        </div>
      `;
      card.addEventListener('click', () => openReceiptModal(tx));
      timelineEl.appendChild(card);
    });

    requestAnimationFrame(() => {
      timelineEl.scrollTop = timelineEl.scrollHeight;
    });
  }

  function playSuccessChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const notes = [587.33, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + idx * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.12);
        osc.stop(ctx.currentTime + idx * 0.12 + 0.26);
      });
    } catch (e) {
      // Ignore audio errors
    }
  }

  function showDebitNotification(amount, smsDate, utr, bank) {
    if (!debitToast || !debitToastBody) return;
    if (debitSender) debitSender.textContent = `GPay • ${bank.name}`;
    debitToastBody.textContent =
      `${bank.name} A/c XX${bank.shortAcc} debited by Rs.${formatINR(amount)}.00 on ${smsDate} transfer to JAVERIYA HAJI ABDUL MAJEED. UPI Ref No ${utr}.`;

    debitToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      debitToast.classList.remove('show');
    }, 6000);
  }

  function updatePinDots() {
    pinDots.forEach((dot, i) => {
      dot.classList.toggle('filled', i < enteredPin.length);
    });
  }

  function showPinError() {
    if (pinErrorEl) pinErrorEl.classList.remove('hidden');
    if (pinDotsContainer) {
      pinDotsContainer.classList.remove('shake');
      void pinDotsContainer.offsetWidth;
      pinDotsContainer.classList.add('shake');
    }
    enteredPin = '';
    updatePinDots();
  }

  function completePayment() {
    const nowInfo = getFormattedNow();
    const utr = generateUTR();
    const bank = BANKS[selectedBankKey] || BANKS.icici;

    const newTx = {
      id: Date.now(),
      dateGroup: nowInfo.fullDate,
      type: 'payment',
      amount: pendingAmount,
      paidDate: nowInfo.shortDate,
      fullDate: nowInfo.fullDate,
      utr,
      bankDisplay: bank.display
    };

    transactions.push(newTx);
    saveTransactions(transactions);

    const successAmountEl = document.getElementById('success-amount');
    const successMetaEl = document.getElementById('success-meta');
    if (successAmountEl) successAmountEl.textContent = `₹${formatINR(pendingAmount)}`;
    if (successMetaEl) successMetaEl.textContent = `${bank.name} • ${nowInfo.fullDate} • UTR ${utr}`;

    showScreen('success');
    playSuccessChime();

    setTimeout(() => {
      showDebitNotification(pendingAmount, nowInfo.smsDate, utr, bank);
    }, 500);
  }

  // Delegated tap handler so JAVERIYA always responds inside Android WebView
  document.addEventListener('click', (e) => {
    const javeriyaBtn = e.target.closest('#btn-javeriya');
    if (javeriyaBtn) {
      renderTimeline();
      showScreen('chat');
      return;
    }

    if (menuDropdown && !e.target.closest('#btn-chat-menu') && !e.target.closest('#chat-menu-dropdown')) {
      menuDropdown.classList.add('hidden');
    }
  });

  const btnBackHome = document.getElementById('btn-back-home');
  if (btnBackHome) {
    btnBackHome.addEventListener('click', () => {
      if (menuDropdown) menuDropdown.classList.add('hidden');
      showScreen('home');
    });
  }

  const btnChatMenu = document.getElementById('btn-chat-menu');
  if (btnChatMenu && menuDropdown) {
    btnChatMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      menuDropdown.classList.toggle('hidden');
    });
  }

  const btnResetHistory = document.getElementById('btn-reset-history');
  if (btnResetHistory) {
    btnResetHistory.addEventListener('click', () => {
      transactions = [...DEFAULT_TRANSACTIONS];
      saveTransactions(transactions);
      renderTimeline();
      if (menuDropdown) menuDropdown.classList.add('hidden');
    });
  }

  const btnOpenPay = document.getElementById('btn-open-pay');
  if (btnOpenPay) {
    btnOpenPay.addEventListener('click', () => {
      if (amountInput) amountInput.value = '';
      if (noteInput) noteInput.value = '';
      pendingAmount = 0;
      if (btnProceedPin) {
        btnProceedPin.disabled = true;
        btnProceedPin.textContent = 'Pay ₹0';
      }
      showScreen('amount');
      if (amountInput) setTimeout(() => amountInput.focus(), 100);
    });
  }

  const btnBackChat = document.getElementById('btn-back-chat');
  if (btnBackChat) {
    btnBackChat.addEventListener('click', () => showScreen('chat'));
  }

  if (bankOptionsEl) {
    bankOptionsEl.addEventListener('click', (e) => {
      const option = e.target.closest('.bank-option');
      if (!option) return;
      selectedBankKey = option.dataset.bank;
      bankOptionsEl.querySelectorAll('.bank-option').forEach((el) => {
        el.classList.toggle('selected', el === option);
      });
    });
  }

  if (amountInput && btnProceedPin) {
    amountInput.addEventListener('input', () => {
      const val = parseInt(amountInput.value, 10);
      if (!isNaN(val) && val > 0) {
        pendingAmount = Math.min(val, 100000);
        btnProceedPin.disabled = false;
        btnProceedPin.textContent = `Pay ₹${formatINR(pendingAmount)}`;
      } else {
        pendingAmount = 0;
        btnProceedPin.disabled = true;
        btnProceedPin.textContent = 'Pay ₹0';
      }
    });

    btnProceedPin.addEventListener('click', () => {
      if (pendingAmount <= 0) return;
      const bank = BANKS[selectedBankKey] || BANKS.icici;
      enteredPin = '';
      updatePinDots();
      if (pinErrorEl) pinErrorEl.classList.add('hidden');

      const pinBankEl = document.getElementById('pin-bank');
      const pinAccEl = document.getElementById('pin-acc');
      const pinAmtEl = document.getElementById('pin-amount-label');
      if (pinBankEl) pinBankEl.textContent = bank.upperName;
      if (pinAccEl) pinAccEl.textContent = bank.masked;
      if (pinAmtEl) pinAmtEl.innerHTML = `<strong>₹${formatINR(pendingAmount)}.00</strong>`;

      showScreen('pin');
    });
  }

  const btnBackPin = document.getElementById('btn-back-pin');
  if (btnBackPin) {
    btnBackPin.addEventListener('click', () => showScreen('amount'));
  }

  const keypad = document.querySelector('.pin-keypad');
  if (keypad) {
    keypad.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const key = btn.dataset.key;

      if (key === 'del') {
        enteredPin = enteredPin.slice(0, -1);
        updatePinDots();
        return;
      }

      if (key === 'ok') {
        if (enteredPin.length < 4) return;
        if (enteredPin !== CORRECT_PIN) {
          showPinError();
          return;
        }
        const procAmtEl = document.getElementById('proc-amount');
        if (procAmtEl) procAmtEl.textContent = `₹${formatINR(pendingAmount)}`;
        showScreen('processing');
        setTimeout(completePayment, 1200);
        return;
      }

      if (enteredPin.length < 4) {
        if (pinErrorEl) pinErrorEl.classList.add('hidden');
        enteredPin += key;
        updatePinDots();
      }
    });
  }

  const btnDoneSuccess = document.getElementById('btn-done-success');
  if (btnDoneSuccess) {
    btnDoneSuccess.addEventListener('click', () => {
      renderTimeline();
      showScreen('chat');
    });
  }

  if (debitToast) {
    debitToast.addEventListener('click', () => debitToast.classList.remove('show'));
  }

  const btnCloseModal = document.getElementById('btn-close-modal');
  if (btnCloseModal && receiptModal) {
    btnCloseModal.addEventListener('click', () => receiptModal.classList.add('hidden'));
    receiptModal.addEventListener('click', (e) => {
      if (e.target === receiptModal) receiptModal.classList.add('hidden');
    });
  }

  // Android hardware back button support inside WebView
  window.handleAndroidBack = function () {
    if (receiptModal && !receiptModal.classList.contains('hidden')) {
      receiptModal.classList.add('hidden');
      return true;
    }
    if (screens.pin && screens.pin.classList.contains('active')) {
      showScreen('amount');
      return true;
    }
    if (screens.amount && screens.amount.classList.contains('active')) {
      showScreen('chat');
      return true;
    }
    if (screens.success && screens.success.classList.contains('active')) {
      renderTimeline();
      showScreen('chat');
      return true;
    }
    if (screens.chat && screens.chat.classList.contains('active')) {
      showScreen('home');
      return true;
    }
    return false;
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
