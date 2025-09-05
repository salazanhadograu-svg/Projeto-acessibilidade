// style.js - lógica de acessibilidade (atalhos, TTS, contraste, fonte, Libras, anúncios)
// Comentários em português

(function () {
  // Elementos principais
  const html = document.documentElement;
  const ariaStatus = document.getElementById('aria-status');
  const contrastBtn = document.getElementById('contrastBtn');
  const increaseBtn = document.getElementById('increaseBtn');
  const decreaseBtn = document.getElementById('decreaseBtn');
  const resetBtn = document.getElementById('resetBtn');
  const readableBtn = document.getElementById('readableBtn');
  const ttsBtn = document.getElementById('ttsBtn');
  const librasBtn = document.getElementById('librasBtn');
  const librasModal = document.getElementById('librasModal');
  const closeLibras = document.getElementById('closeLibras');
  const yearSpan = document.getElementById('year');
  const focusMain = document.getElementById('focusMain');
  const contactForm = document.getElementById('contactForm');

  // Estado e limites
  let fontScale = 1.0;
  const minScale = 0.9;
  const maxScale = 1.8;
  const step = 0.1;

  let ttsOn = false;
  let synth = window.speechSynthesis || null;
  let utterance = null;

  // Inicialização: carregar preferências
  function loadPrefs() {
    try {
      const raw = localStorage.getItem('a11y-prefs');
      if (raw) {
        const p = JSON.parse(raw);
        if (p.fontScale) fontScale = p.fontScale;
        if (p.highContrast) html.classList.add('hc');
        if (p.readableMode) html.classList.add('readable');
        if (p.showLibras) showLibras(true);
      }
    } catch (e) { /* ignorar */ }
    applyFontScale();
    updateButtonsState();
  }

  function savePrefs() {
    try {
      localStorage.setItem('a11y-prefs', JSON.stringify({
        fontScale,
        highContrast: html.classList.contains('hc'),
        readableMode: html.classList.contains('readable'),
        showLibras: librasModal.getAttribute('aria-hidden') === 'false'
      }));
    } catch (e) { /* ignorar */ }
  }

  function announce(message) {
    // Força atualização do aria-live limpando antes
    ariaStatus.textContent = '';
    setTimeout(() => { ariaStatus.textContent = message; }, 60);
  }

  // Fonte
  function applyFontScale() {
    // Base 16px * scale
    const px = (16 * fontScale);
    document.documentElement.style.fontSize = px + 'px';
    announce(`Tamanho da fonte ${Math.round(fontScale * 100)}%.`);
    savePrefs();
  }
  function increaseFont() {
    const next = Math.min(maxScale, +(fontScale + step).toFixed(2));
    if (next !== fontScale) {
      fontScale = next;
      applyFontScale();
    }
  }
  function decreaseFont() {
    const next = Math.max(minScale, +(fontScale - step).toFixed(2));
    if (next !== fontScale) {
      fontScale = next;
      applyFontScale();
    }
  }
  function resetFont() {
    fontScale = 1;
    applyFontScale();
    announce('Tamanho da fonte restaurado para 100%.');
  }

  // Contraste
  function toggleContrast() {
    const is = html.classList.toggle('hc');
    contrastBtn.setAttribute('aria-pressed', String(is));
    announce(`Alto contraste ${is ? 'ativado' : 'desativado'}.`);
    savePrefs();
  }

  // Legibilidade
  function toggleReadable() {
    const is = html.classList.toggle('readable');
    readableBtn.setAttribute('aria-pressed', String(is));
    announce(`Modo de legibilidade ${is ? 'ativado' : 'desativado'}.`);
    savePrefs();
  }

  // TTS (Web Speech API)
  const ttsText = "Bem-vinda e bem-vindo ao nosso portal de inclusão. " +
    "Use os botões para ajustar o tamanho da fonte, o contraste, e ativar a leitura em voz alta. " +
    "Você também pode assistir aos vídeos com legendas ou abrir a janela de Libras no canto da tela.";

  function speak() {
    if (!synth) {
      announce('Leitura em voz não disponível neste navegador.');
      return;
    }
    try {
      synth.cancel();
      utterance = new SpeechSynthesisUtterance(ttsText);
      utterance.lang = 'pt-BR';
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onend = () => {
        ttsOn = false;
        ttsBtn.setAttribute('aria-pressed', 'false');
        announce('Leitura em voz finalizada.');
      };
      synth.speak(utterance);
      ttsOn = true;
      ttsBtn.setAttribute('aria-pressed', 'true');
      announce('Leitura em voz iniciada.');
    } catch (e) {
      announce('Não foi possível iniciar a leitura.');
    }
  }

  function stopSpeak() {
    try {
      synth?.cancel();
      ttsOn = false;
      ttsBtn.setAttribute('aria-pressed', 'false');
      announce('Leitura em voz interrompida.');
    } catch (e) { /* ignorar */ }
  }

  // Libras modal
  function showLibras(show) {
    const isShow = typeof show === 'boolean' ? show : librasModal.getAttribute('aria-hidden') === 'true';
    const target = !!show || isShow;
    if (target) {
      librasModal.setAttribute('aria-hidden', 'false');
      librasBtn.setAttribute('aria-pressed', 'true');
      librasModal.style.display = 'block';
      announce('Janela de Libras exibida.');
    } else {
      librasModal.setAttribute('aria-hidden', 'true');
      librasBtn.setAttribute('aria-pressed', 'false');
      librasModal.style.display = 'none';
      announce('Janela de Libras oculta.');
    }
    savePrefs();
  }

  // Atualizar atributos dos botões conforme classes
  function updateButtonsState() {
    contrastBtn.setAttribute('aria-pressed', String(html.classList.contains('hc')));
    readableBtn.setAttribute('aria-pressed', String(html.classList.contains('readable')));
    ttsBtn.setAttribute('aria-pressed', String(ttsOn));
    librasBtn.setAttribute('aria-pressed', String(librasModal.getAttribute('aria-hidden') === 'false'));
  }

  // Atalhos de teclado globais
  function onKey(e) {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;

    if (e.key === '+' || e.key === '=' ) { e.preventDefault(); increaseFont(); }
    if (e.key === '-' || e.key === '_' ) { e.preventDefault(); decreaseFont(); }
    if (e.key.toLowerCase() === 'c') { e.preventDefault(); toggleContrast(); }
    if (e.key.toLowerCase() === 'r') { e.preventDefault(); ttsOn ? stopSpeak() : speak(); }
    if (e.key.toLowerCase() === 'l') { e.preventDefault(); toggleLibrasState(); }
  }

  function toggleLibrasState() {
    const hidden = librasModal.getAttribute('aria-hidden') === 'true';
    showLibras(hidden);
  }

  // Event listeners
  function attachEvents() {
    increaseBtn.addEventListener('click', increaseFont);
    decreaseBtn.addEventListener('click', decreaseFont);
    resetBtn.addEventListener('click', resetFont);
    contrastBtn.addEventListener('click', toggleContrast);
    readableBtn.addEventListener('click', toggleReadable);
    ttsBtn.addEventListener('click', () => (ttsOn ? stopSpeak() : speak()));
    librasBtn.addEventListener('click', toggleLibrasState);
    closeLibras.addEventListener('click', () => showLibras(false));
    focusMain.addEventListener('click', () => {
      const main = document.getElementById('conteudo');
      main && main.focus();
    });
    contactForm && contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      announce('Formulário enviado com sucesso. Obrigado!');
      contactForm.reset();
    });

    document.addEventListener('keydown', onKey);
  }

  // Estado inicial do ano
  function initYear() {
    if (yearSpan) yearSpan.textContent = new Date().getFullYear();
  }

  // Inicializar tudo
  function init() {
    initYear();
    loadPrefs();
    attachEvents();
    updateButtonsState();
  }

  // Start
  init();

  // Expor algumas funções para debugging / console (opcional)
  window.__a11y = {
    increaseFont, decreaseFont, resetFont, toggleContrast, toggleReadable, speak, stopSpeak, showLibras
  };

})();
