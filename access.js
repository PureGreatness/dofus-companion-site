(() => {
  'use strict';
  const API = 'https://tfnlkgfvnjjpjilbnpmx.supabase.co/functions/v1/';
  const KEEP = 'dc-key-recovery';
  const $ = id => document.getElementById(id);
  const select = tab => document.dispatchEvent(new CustomEvent('dc:select-tab', { detail: { group: 'access', tab } }));
  let currentRecovery = '';
  let restoreSequence = 0;
  let taskChosen = false;
  document.addEventListener('click', event => {
    if (event.target.closest('[data-tabs="access"] [data-tab], [data-open-access]')) taskChosen = true;
  });
  document.querySelector('[data-tabs="access"]').addEventListener('keydown', event => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End', ' ', 'Enter'].includes(event.key)) taskChosen = true;
  });
  const store = code => { try { code ? localStorage.setItem(KEEP, code) : localStorage.removeItem(KEEP); } catch {} };
  const saved = () => { try { return localStorage.getItem(KEEP) || ''; } catch { return ''; } };
  const busy = (form, active) => {
    form.setAttribute('aria-busy', String(active));
    form.querySelectorAll('button[type="submit"]').forEach(button => { button.disabled = active; });
  };
  const fieldError = (id, message) => {
    const input = $(id), error = $(`${id}-err`);
    input.setAttribute('aria-invalid', String(Boolean(message)));
    error.textContent = message; error.hidden = !message;
    if (message) input.focus();
  };
  ['f-code', 'f-nick', 'f-rec'].forEach(id => $(id).addEventListener('input', () => fieldError(id, '')));
  async function call(path, body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal, cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) { const error = new Error(data.error || 'unavailable'); error.status = response.status; throw error; }
      return data;
    } finally { clearTimeout(timer); }
  }
  const errorText = error => {
    if (error.message === 'rate_limited') return 'Demasiadas tentativas. Aguarda um pouco e volta a tentar.';
    if (error.name === 'AbortError') return 'O servidor demorou a responder. Tenta novamente.';
    return 'Não foi possível contactar o servidor. Tenta novamente dentro de momentos.';
  };
  function showState(data, recovery, switchTab = true) {
    currentRecovery = recovery;
    $('key-ask').hidden = true; $('key-state').hidden = false;
    $('key-nick').textContent = data.nickname || 'O teu pedido';
    $('key-box').hidden = true; $('key-dl').hidden = true; $('key-canal').hidden = true;
    $('key-value').textContent = ''; $('key-dl-rec').value = recovery;
    $('key-rec-value').textContent = recovery;
    $('key-state-status').textContent = '';
    $('key-copy').textContent = 'Copiar';
    const approved = data.status === 'approved';
    const paused = approved && data.paused === true;
    const expired = approved && (data.expired === true || (data.expires_at && Date.parse(data.expires_at) <= Date.now()));
    let status = data.status, label = 'A aguardar aprovação', message = 'O teu pedido foi recebido. Volta aqui para consultar a resposta.';
    if (approved) {
      label = 'Acesso aprovado'; message = 'Copia a chave para ativares a app após a instalação.';
      if (paused) { status = 'paused'; label = 'Acesso em pausa'; message = 'O teu acesso está em pausa. Contacta quem te deu acesso ou volta a consultar mais tarde.'; }
      else if (expired) { status = 'expired'; label = 'Acesso expirado'; message = 'O prazo da tua chave terminou. Contacta quem te deu acesso para o prolongar.'; }
      else {
        if (data.key) { $('key-value').textContent = data.key; $('key-box').hidden = false; }
        if (data.key && data.version) { $('key-dl').hidden = false; $('key-dl-btn').textContent = `Descarregar v${data.version}`; }
        else message += ' O download desta versão ainda não está disponível.';
        if (data.expires_at && Number.isFinite(Date.parse(data.expires_at))) message += ` Válida até ${new Date(data.expires_at).toLocaleDateString('pt-PT')}.`;
      }
      if (data.canal === 'beta' || data.canal === 'amigos') { $('key-canal').textContent = data.canal === 'beta' ? 'Beta' : 'Amigos'; $('key-canal').hidden = false; }
    } else if (data.status === 'rejected') { label = 'Pedido recusado'; message = 'Este pedido não foi aprovado. Podes contactar quem te convidou.'; }
    else if (data.status === 'revoked') { label = 'Acesso revogado'; message = 'O acesso associado a este pedido foi revogado.'; }
    else if (data.status !== 'pending') { label = 'Estado indisponível'; message = 'Atualiza o estado do pedido dentro de momentos.'; }
    $('key-pill').textContent = label; $('key-pill').dataset.status = status;
    $('key-text').textContent = message;
    $('key-forget').hidden = !['rejected', 'revoked'].includes(data.status);
    if (switchTab) select('request');
  }
  $('dl').addEventListener('submit', event => {
    $('f-code').value = $('f-code').value.trim();
    if (!$('f-code').value) { event.preventDefault(); fieldError('f-code', 'Introduz o código de download que recebeste.'); }
  });
  $('key-ask').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.getAttribute('aria-busy') === 'true') return;
    const nickname = $('f-nick').value.trim().replace(/\s+/g, ' ');
    if (nickname.length < 2 || nickname.length > 32 || /[<>]/.test(nickname)) { fieldError('f-nick', 'Usa um nickname de 2 a 32 caracteres, sem < ou >.'); return; }
    busy(form, true); $('key-ask-status').textContent = 'A enviar o pedido…';
    ++restoreSequence;
    try {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      const recovery = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      const data = await call('keys/request', { nickname, recovery });
      store(recovery); showState(data, recovery);
    } catch (error) {
      if (error.message === 'nickname_taken') fieldError('f-nick', 'Este nickname já tem um pedido. Recupera-o com o teu código de recuperação.');
      else if (error.message === 'bad_nickname') fieldError('f-nick', 'Revê o nickname e tenta novamente.');
      else $('key-ask-status').textContent = errorText(error);
    } finally { busy(form, false); if ($('key-ask-status').textContent === 'A enviar o pedido…') $('key-ask-status').textContent = ''; }
  });
  $('key-open').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget;
    if (form.getAttribute('aria-busy') === 'true') return;
    const recovery = $('f-rec').value.trim();
    if (!recovery) { fieldError('f-rec', 'Introduz o teu código de recuperação.'); return; }
    busy(form, true); $('key-open-status').textContent = 'A procurar o pedido…';
    ++restoreSequence;
    try { const data = await call('keys/status', { recovery }); store(recovery); showState(data, recovery); }
    catch (error) {
      if (error.status === 404) fieldError('f-rec', 'Não encontrámos um pedido com este código. Confirma se o copiaste por completo.');
      else $('key-open-status').textContent = errorText(error);
    } finally { busy(form, false); if ($('key-open-status').textContent === 'A procurar o pedido…') $('key-open-status').textContent = ''; }
  });
  $('key-refresh').addEventListener('click', async () => {
    if (!currentRecovery) return;
    const recovery = currentRecovery;
    $('key-refresh').disabled = true; $('key-state-status').textContent = 'A atualizar…';
    try { const data = await call('keys/status', { recovery }); if (recovery === currentRecovery) showState(data, recovery, false); }
    catch (error) {
      if (recovery !== currentRecovery) return;
      if (error.status === 404) {
        showState({ nickname: $('key-nick').textContent, status: 'unavailable' }, recovery, false);
        $('key-text').textContent = 'Este pedido já não está disponível. Confirma o teu código de recuperação ou faz outro pedido.';
        $('key-forget').hidden = false;
        if (saved() === recovery) store('');
      } else $('key-state-status').textContent = errorText(error);
    }
    finally { $('key-refresh').disabled = false; }
  });
  $('key-forget').addEventListener('click', () => {
    ++restoreSequence; store(''); currentRecovery = ''; $('key-state').hidden = true;
    $('key-ask').hidden = false; $('key-ask-status').textContent = ''; $('f-nick').focus();
  });
  $('key-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('key-value').textContent); $('key-copy').textContent = 'Copiada'; }
    catch { $('key-state-status').textContent = 'Seleciona a chave acima e copia-a manualmente.'; }
  });
  const params = new URLSearchParams(location.search);
  const keyError = params.get('chave');
  const downloadError = params.has('erro');
  if (keyError || downloadError) {
    params.delete('chave'); params.delete('erro');
    history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : '') + '#descarregar');
    if (downloadError) { select('download'); fieldError('f-code', 'Código inválido ou indisponível. Confirma o código que recebeste.'); }
    else { select('recover'); $('key-open-status').textContent = keyError === 'expirada' ? 'O acesso está expirado ou em pausa. Recupera o pedido para veres o seu estado.' : keyError === 'sem-versao' ? 'A versão ainda não está disponível. Recupera o pedido e tenta mais tarde.' : 'Recupera o teu pedido para confirmares o acesso.'; }
  }
  const recovery = saved();
  if (recovery) {
    const sequence = restoreSequence;
    call('keys/status', { recovery }).then(data => {
      if (sequence === restoreSequence) showState(data, recovery, !keyError && !downloadError && !taskChosen);
    }).catch(error => {
      if (sequence !== restoreSequence) return;
      if (error.status === 404 && saved() === recovery) store('');
      else { $('key-ask-status').textContent = 'Não foi possível atualizar o pedido guardado. Usa Recuperar pedido para tentar novamente.'; }
    });
  }
  fetch(API + 'download', { cache: 'no-store', signal: AbortSignal.timeout(10000) }).then(response => response.ok ? response.json() : null).then(data => {
    if (!data?.version) return;
    const size = Number(data.size);
    $('dl-meta').textContent = `Windows 10 / 11 · v${data.version}${size > 0 ? ` · ${new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 1 }).format(size / 1048576)} MB` : ''}`;
  }).catch(() => {});
})();
