(() => {
  const $ = (id) => document.getElementById(id);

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

  // Janela para visualizar as fotos dentro do próprio site
  const visualizador = document.createElement('dialog');
  visualizador.className = 'visualizador-foto';
  visualizador.setAttribute('aria-label', 'Visualização da foto');
  const fechar = document.createElement('button');
  fechar.type = 'button';
  fechar.className = 'fechar-visualizador';
  fechar.textContent = '×';
  fechar.setAttribute('aria-label', 'Fechar foto');
  const fotoAmpliada = document.createElement('img');
  fotoAmpliada.alt = 'Foto ampliada';
  visualizador.append(fechar, fotoAmpliada);
  document.body.append(visualizador);

  fechar.addEventListener('click', () => visualizador.close());
  visualizador.addEventListener('click', (event) => {
    if (event.target === visualizador) visualizador.close();
  });

  function criarCard(item) {
    const article = document.createElement('article');
    article.className = 'card';

    if (item.imagem) {
      const botaoFoto = document.createElement('button');
      botaoFoto.type = 'button';
      botaoFoto.className = 'foto-btn';
      botaoFoto.setAttribute('aria-label', 'Ampliar foto');

      const img = document.createElement('img');
      img.src = item.imagem;
      img.alt = item.titulo || 'Trabalho realizado pela Boa Vista';
      img.loading = 'lazy';

      botaoFoto.append(img);
      botaoFoto.addEventListener('click', () => {
        fotoAmpliada.src = item.imagem;
        fotoAmpliada.alt = img.alt;
        visualizador.showModal();
      });
      article.append(botaoFoto);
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
})();