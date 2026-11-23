(() => {
  const $ = (id) => document.getElementById(id);
  const ZAP = '5535998256383';

  // Tema claro/escuro
  const temaSalvo = localStorage.getItem('bv_tema');
  if (temaSalvo === 'claro' || temaSalvo === 'escuro') {
    document.documentElement.dataset.tema = temaSalvo;
  }
  $('btnTema')?.addEventListener('click', () => {
    const atual = document.documentElement.dataset.tema || 'escuro';
    const novo = atual === 'escuro' ? 'claro' : 'escuro';
    document.documentElement.dataset.tema = novo;
    localStorage.setItem('bv_tema', novo);
  });

  // Menu para celulares
  const btnMenu = $('btnMenu');
  const menu = $('menu');
  btnMenu?.addEventListener('click', () => {
    const aberto = menu.classList.toggle('aberto');
    btnMenu.setAttribute('aria-expanded', String(aberto));
  });
  menu?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    menu.classList.remove('aberto');
    btnMenu?.setAttribute('aria-expanded', 'false');
  }));

  function criarCard(item) {
    const article = document.createElement('article');
    article.className = 'card';
    if (item.imagem) {
      const img = document.createElement('img');
      img.src = item.imagem;
      img.alt = item.titulo || 'Trabalho realizado pela Boa Vista';
      img.loading = 'lazy';
      article.append(img);
    }
    const corpo = document.createElement('div');
    corpo.className = 'card-conteudo';
    if (item.titulo) {
      const h3 = document.createElement('h3');
      h3.textContent = item.titulo;
      corpo.append(h3);
    }
    if (item.descricao) {
      const p = document.createElement('p');
      p.textContent = item.descricao;
      corpo.append(p);
    }
    article.append(corpo);
    return article;
  }

  async function carregarConteudo() {
    try {
      const resposta = await fetch('./content.json');
      if (!resposta.ok) throw new Error('Não foi possível carregar os conteúdos.');
      const dados = await resposta.json();
      ['toldos', 'servicos', 'materiais'].forEach(secao => {
        const grade = $('grade-' + secao);
        if (!grade) return;
        grade.replaceChildren();
        (Array.isArray(dados[secao]) ? dados[secao] : []).forEach(item => grade.append(criarCard(item)));
        if (!grade.children.length) {
          const p = document.createElement('p');
          p.className = 'sub';
          p.textContent = 'Em breve, novidades nesta seção. Entre em contato para saber mais.';
          grade.append(p);
        }
      });
    } catch (erro) {
      console.error(erro);
    }
  }
  carregarConteudo();

  // Formulário processado pela própria Netlify (sem banco de dados).
  const form = $('formContato');
  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const aviso = $('msgContato');
    const botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    aviso.textContent = 'Enviando...';
    try {
      const dados = new URLSearchParams(new FormData(form)).toString();
      const resposta = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: dados
      });
      if (!resposta.ok) throw new Error('Falha no envio. Tente pelo WhatsApp.');
      form.reset();
      aviso.textContent = 'Mensagem enviada! Obrigado pelo contato.';
      aviso.className = 'aviso sucesso';
    } catch (erro) {
      aviso.textContent = erro.message || 'Não foi possível enviar. Tente pelo WhatsApp.';
      aviso.className = 'aviso erro';
    } finally {
      botao.disabled = false;
    }
  });

  $('btnZapForm')?.addEventListener('click', () => {
    const form = $('formContato');
    const nome = form.nome.value.trim();
    const telefone = form.telefone.value.trim();
    const mensagem = form.mensagem.value.trim();
    if (!mensagem) {
      $('msgContato').textContent = 'Escreva sua mensagem primeiro.';
      form.mensagem.focus();
      return;
    }
    const texto = `Olá! Meu nome é ${nome || '—'}. Meu telefone: ${telefone || '—'}. ${mensagem}`;
    window.open(`https://wa.me/${ZAP}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  });
})();
