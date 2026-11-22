
const ZAP = '5535998256383';

const $ = id => document.getElementById(id);

const SECOES_FIXAS = ['toldos', 'servicos', 'materiais'];

let token = null;
let sessao = { role: null };
let conteudo = {};
let secoes = [];
let paginaAtual = 'inicio';
let itemEditando = null;
let toastTimer;

try {
  token = localStorage.getItem('bv_token');
} catch (e) {}

// ---------------- API ----------------

async function api(url, opcoes = {}) {
  const headers = {
    'Content-Type': 'application/json'
  };

  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }

  let resposta;

  try {
    resposta = await fetch(url, {
      ...opcoes,
      headers
    });
  } catch (e) {
    throw new Error('Não foi possível conectar ao servidor.');
  }

  let dados = {};

  try {
    dados = await resposta.json();
  } catch (e) {}

  if (!resposta.ok) {
    throw new Error(dados.erro || 'Ocorreu um erro.');
  }

  return dados;
}

// ---------------- ELEMENTOS ----------------

function el(tag, props = {}, ...filhos) {
  const elemento = document.createElement(tag);

  Object.entries(props).forEach(([chave, valor]) => {
    if (chave === 'class') {
      elemento.className = valor;
    } else if (chave.startsWith('on')) {
      elemento.addEventListener(chave.substring(2), valor);
    } else {
      elemento.setAttribute(chave, valor);
    }
  });

  filhos.forEach(filho => elemento.append(filho));

  return elemento;
}

function aviso(id, texto, tipo = '') {
  const elemento = $(id);

  if (!elemento) return;

  elemento.textContent = texto;
  elemento.className = 'aviso ' + tipo;
}

function toast(texto, tipo = '') {
  $('toast').textContent = texto;
  $('toast').className = 'mostra ' + tipo;

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    $('toast').className = '';
  }, 3500);
}

function confirmar(texto) {
  return new Promise(resolve => {
    const dialogo = $('dlgConfirma');

    $('confTexto').textContent = texto;
    dialogo.returnValue = '';

    dialogo.addEventListener('close', () => {
      resolve(dialogo.returnValue === 'sim');
    }, { once: true });

    dialogo.showModal();
  });
}

// ---------------- IMAGENS ----------------

function reduzirFoto(arquivo, maxLado = 1400, qualidade = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(arquivo);
    const imagem = new Image();

    imagem.onload = () => {
      let largura = imagem.width;
      let altura = imagem.height;

      const escala = Math.min(
        1,
        maxLado / Math.max(largura, altura)
      );

      largura = Math.round(largura * escala);
      altura = Math.round(altura * escala);

      const canvas = document.createElement('canvas');

      canvas.width = largura;
      canvas.height = altura;

      const contexto = canvas.getContext('2d');

      contexto.fillStyle = '#fff';
      contexto.fillRect(0, 0, largura, altura);

      contexto.drawImage(
        imagem,
        0,
        0,
        largura,
        altura
      );

      URL.revokeObjectURL(url);

      resolve(
        canvas.toDataURL('image/jpeg', qualidade)
      );
    };

    imagem.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível abrir essa imagem.'));
    };

    imagem.src = url;
  });
}

// ---------------- TEMA ----------------

function aplicarTema(tema, salvar = false) {
  document.documentElement.dataset.tema = tema;

  if (salvar) {
    try {
      localStorage.setItem('bv_tema', tema);
    } catch (e) {}
  }

  document.querySelectorAll('.seg button').forEach(botao => {
    botao.setAttribute(
      'aria-pressed',
      String(botao.dataset.tema === tema)
    );
  });

  const meta = document.querySelector('meta[name="theme-color"]');

  if (meta) {
    meta.content = tema === 'claro' ? '#faf8f3' : '#0d0d0d';
  }
}

// ---------------- CONFIGURAÇÕES ----------------

function abrirConfig(abrir) {
  $('painelConfig').hidden = !abrir;

  $('btnConfig').setAttribute(
    'aria-expanded',
    String(abrir)
  );
}

// ---------------- CONTEÚDO DO SITE ----------------

async function carregarConteudo() {
  try {
    const dados = await api('/api/content');

    secoes = Array.isArray(dados.secoes)
      ? dados.secoes
      : [];

    conteudo = dados.content || {};

    secoes.forEach(secao => {
      if (!Array.isArray(conteudo[secao.id])) {
        conteudo[secao.id] = [];
      }
    });

    renderizarSecoesDinamicas();
    desenharTodasSecoes();
  } catch (erro) {
    toast(erro.message, 'erro');
  }
}

function desenharTodasSecoes() {
  secoes.forEach(secao => {
    desenharSecao(secao.id);
  });
}

function desenharSecao(id) {
  const grade = $('grade-' + id);

  if (!grade) return;

  grade.replaceChildren();

  const itens = conteudo[id] || [];

  if (!itens.length) {
    grade.append(
      el('p', { class: 'sub' }, 'Em breve.')
    );

    return;
  }

  itens.forEach(item => {
    const corpo = el(
      'div',
      { class: 'corpo' },
      el('h3', {}, item.titulo)
    );

    if (item.descricao) {
      corpo.append(
        el('p', {}, item.descricao)
      );
    }

    const card = el('div', { class: 'card' });

    if (item.foto) {
      const botaoFoto = el(
        'button',
        {
          class: 'foto-btn',
          type: 'button',
          'aria-label': 'Ampliar foto: ' + item.titulo,
          onclick: () => abrirFoto(item.foto)
        },
        el('img', {
          src: item.foto,
          alt: item.titulo,
          loading: 'lazy'
        })
      );

      card.append(botaoFoto);
    } else {
      card.append(
        el('div', { class: 'sem-foto' })
      );
    }

    card.append(corpo);
    grade.append(card);
  });
}

// ---------------- FOTO AMPLIADA ----------------

function abrirFoto(src) {
  const lightbox = el(
    'div',
    { class: 'lightbox' },
    el('img', { src, alt: 'Imagem ampliada' }),
    el('button', {
      type: 'button',
      'aria-label': 'Fechar imagem',
      onclick: () => lightbox.remove()
    }, '✕')
  );

  lightbox.addEventListener('click', evento => {
    if (evento.target === lightbox) {
      lightbox.remove();
    }
  });

  document.body.append(lightbox);
}

// ---------------- SEÇÕES DINÂMICAS ----------------

function renderizarSecoesDinamicas() {
  document.querySelectorAll('[data-secao-dinamica]').forEach(item => {
    item.remove();
  });

  const contato = $('contato');

  secoes
    .filter(secao => !SECOES_FIXAS.includes(secao.id))
    .forEach((secao, indice) => {
      const bloco = el('section', {
        id: secao.id,
        class: 'secao' + (indice % 2 ? ' alt' : ''),
        'data-secao-dinamica': '1'
      });

      bloco.append(
        el('h2', {}, secao.nome)
      );

      if (secao.descricao) {
        bloco.append(
          el('p', { class: 'sub' }, secao.descricao)
        );
      }

      bloco.append(
        el('div', {
          class: 'grade',
          id: 'grade-' + secao.id
        })
      );

      contato.before(bloco);

      const link = el('a', {
        href: '#' + secao.id,
        'data-secao-dinamica': '1'
      }, secao.nome);

      $('menu').insertBefore(
        link,
        $('menu').querySelector('a[href="#contato"]')
      );
    });
}

// ---------------- PAINEL ADMINISTRATIVO ----------------

function abrirPainelAdmin() {
  if (sessao.role !== 'admin') {
    toast('Acesso não autorizado.', 'erro');
    return;
  }

  $('principal').hidden = true;
  $('painelAdmin').hidden = false;

  abrirConfig(false);

  abrirPaginaAdmin('inicio');

  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
}

function voltarSite() {
  $('painelAdmin').hidden = true;
  $('principal').hidden = false;

  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
}

function abrirPaginaAdmin(pagina) {
  if (sessao.role !== 'admin') return;

  paginaAtual = pagina;
  itemEditando = null;

  document.querySelectorAll('.admin-link[data-pagina]').forEach(botao => {
    botao.classList.toggle(
      'ativo',
      botao.dataset.pagina === pagina
    );
  });

  const area = $('adminConteudo');

  area.replaceChildren();

  if (pagina === 'inicio') {
    paginaInicio(area);
  } else if (pagina === 'mensagens') {
    paginaMensagens(area);
  } else if (pagina === 'secoes') {
    paginaSecoes(area);
  } else {
    paginaConteudo(area, pagina);
  }
}

function tituloPainel(area, titulo, descricao) {
  area.append(
    el('div', { class: 'admin-cabecalho' },
      el('p', { class: 'admin-sobretitulo' }, 'ADMINISTRAÇÃO'),
      el('h1', {}, titulo),
      el('p', { class: 'sub' }, descricao)
    )
  );
}

function paginaInicio(area) {
  tituloPainel(
    area,
    'Visão geral',
    'Bem-vindo ao painel administrativo da Boa Vista.'
  );

  const resumo = el('div', { class: 'admin-resumo' });

  const itens = [
    ['Toldos cadastrados', (conteudo.toldos || []).length],
    ['Serviços cadastrados', (conteudo.servicos || []).length],
    ['Materiais cadastrados', (conteudo.materiais || []).length]
  ];

  itens.forEach(([nome, quantidade]) => {
    resumo.append(
      el('div', { class: 'resumo-card' },
        el('span', {}, nome),
        el('strong', {}, String(quantidade))
      )
    );
  });

  area.append(resumo);

  area.append(
    el('div', { class: 'admin-boas-vindas' },
      el('h2', {}, 'Gerencie seu site'),
      el('p', {},
        'Escolha uma opção na barra lateral para cadastrar, editar ou excluir os conteúdos. As alterações são salvas automaticamente.'
      )
    )
  );
}

// ---------------- EDITAR TOLDOS, SERVIÇOS E MATERIAIS ----------------

function nomeSecao(id) {
  const nomes = {
    toldos: 'Toldos',
    servicos: 'Serviços realizados',
    materiais: 'Materiais'
  };

  const secao = secoes.find(item => item.id === id);

  return nomes[id] || (secao ? secao.nome : 'Conteúdo');
}

function paginaConteudo(area, secao) {
  tituloPainel(
    area,
    nomeSecao(secao),
    'Adicione novos itens ou edite os conteúdos já publicados no site.'
  );

  const formulario = el('form', {
    class: 'admin-editor',
    id: 'formAdminConteudo'
  });

  const titulo = el('input', {
    name: 'titulo',
    required: '',
    maxlength: '80',
    placeholder: 'Digite o título'
  });

  const descricao = el('textarea', {
    name: 'descricao',
    rows: '3',
    maxlength: '400',
    placeholder: 'Digite uma descrição'
  });

  const foto = el('input', {
    name: 'foto',
    type: 'file',
    accept: 'image/png,image/jpeg,image/webp'
  });

  const previa = el('img', {
    class: 'admin-previa',
    alt: 'Prévia da imagem',
    hidden: ''
  });

  const imagemAtual = el('p', {
    class: 'admin-imagem-atual'
  });

  foto.addEventListener('change', () => {
    const arquivo = foto.files[0];

    if (!arquivo) {
      previa.hidden = true;
      return;
    }

    previa.src = URL.createObjectURL(arquivo);
    previa.hidden = false;
  });

  formulario.append(
    el('h2', { id: 'tituloFormulario' }, 'Adicionar conteúdo'),

    el('label', {}, 'Título', titulo),
    el('label', {}, 'Descrição', descricao),
    el('label', {}, 'Foto', foto),

    imagemAtual,
    previa,

    el('div', { class: 'botoes' },
      el('button', {
        class: 'btn zap',
        type: 'submit'
      }, 'Salvar conteúdo'),

      el('button', {
        class: 'btn cinza',
        type: 'button',
        onclick: limparFormularioAdmin
      }, 'Cancelar')
    ),

    el('p', {
      id: 'avisoAdmin',
      class: 'aviso',
      role: 'status'
    })
  );

  area.append(formulario);

  const lista = el('div', {
    id: 'listaItensAdmin',
    class: 'lista-itens-admin'
  });

  area.append(
    el('h2', { class: 'admin-titulo-lista' }, 'Conteúdos cadastrados'),
    lista
  );

  formulario.addEventListener('submit', async evento => {
    evento.preventDefault();

    const botao = formulario.querySelector(
      'button[type="submit"]'
    );

    botao.disabled = true;

    try {
      const corpo = {
        titulo: titulo.value,
        descricao: descricao.value
      };

      if (foto.files[0]) {
        corpo.foto = await reduzirFoto(foto.files[0]);
      }

      let resposta;

      if (itemEditando) {
        resposta = await api(
          '/api/content/' + secao + '/' + itemEditando.id,
          {
            method: 'PUT',
            body: JSON.stringify(corpo)
          }
        );

        const indice = conteudo[secao].findIndex(
          item => item.id === itemEditando.id
        );

        if (indice !== -1) {
          conteudo[secao][indice] = resposta;
        }

        toast('Conteúdo atualizado!');
      } else {
        resposta = await api(
          '/api/content/' + secao,
          {
            method: 'POST',
            body: JSON.stringify(corpo)
          }
        );

        if (!conteudo[secao]) {
          conteudo[secao] = [];
        }

        conteudo[secao].push(resposta);

        toast('Conteúdo adicionado!');
      }

      desenharSecao(secao);

      itemEditando = null;
      formulario.reset();

      previa.hidden = true;
      imagemAtual.textContent = '';

      $('tituloFormulario').textContent = 'Adicionar conteúdo';

      botao.textContent = 'Salvar conteúdo';

      listarItensAdmin(lista, secao);
    } catch (erro) {
      $('avisoAdmin').textContent = erro.message;
      $('avisoAdmin').className = 'aviso erro';
    }

    botao.disabled = false;
  });

  listarItensAdmin(lista, secao);
}

function limparFormularioAdmin() {
  const formulario = $('formAdminConteudo');

  if (!formulario) return;

  formulario.reset();

  itemEditando = null;

  $('tituloFormulario').textContent = 'Adicionar conteúdo';

  formulario.querySelector('button[type="submit"]').textContent =
    'Salvar conteúdo';

  formulario.querySelector('.admin-previa').hidden = true;

  formulario.querySelector('.admin-imagem-atual').textContent = '';

  $('avisoAdmin').textContent = '';
}

function editarItem(secao, item) {
  abrirPaginaAdmin(secao);

  itemEditando = item;

  const formulario = $('formAdminConteudo');

  formulario.titulo.value = item.titulo;
  formulario.descricao.value = item.descricao || '';

  $('tituloFormulario').textContent = 'Editar conteúdo';

  formulario.querySelector('button[type="submit"]').textContent =
    'Salvar alterações';

  formulario.querySelector('.admin-imagem-atual').textContent =
    item.foto
      ? 'Já existe uma imagem. Envie outra somente se quiser substituí-la.'
      : 'Este item ainda não possui imagem.';
}

function listarItensAdmin(lista, secao) {
  lista.replaceChildren();

  const itens = conteudo[secao] || [];

  if (!itens.length) {
    lista.append(
      el('p', { class: 'sub' }, 'Nenhum conteúdo cadastrado.')
    );

    return;
  }

  itens.forEach(item => {
    const informacao = el(
      'div',
      { class: 'item-admin-info' },
      el('strong', {}, item.titulo),
      el('p', {}, item.descricao || 'Sem descrição.')
    );

    const acoes = el('div', { class: 'item-admin-acoes' });

    acoes.append(
      el('button', {
        class: 'btn peq sec',
        type: 'button',
        onclick: () => editarItem(secao, item)
      }, 'Editar'),

      el('button', {
        class: 'btn peq perigo',
        type: 'button',
        onclick: () => apagarItem(secao, item)
      }, 'Apagar')
    );

    lista.append(
      el('div', { class: 'item-admin' }, informacao, acoes)
    );
  });
}

async function apagarItem(secao, item) {
  if (!(await confirmar('Deseja apagar "' + item.titulo + '"?'))) {
    return;
  }

  try {
    await api(
      '/api/content/' + secao + '/' + item.id,
      { method: 'DELETE' }
    );

    conteudo[secao] = conteudo[secao].filter(
      x => x.id !== item.id
    );

    desenharSecao(secao);

    const lista = $('listaItensAdmin');

    if (lista) {
      listarItensAdmin(lista, secao);
    }

    toast('Conteúdo apagado.');
  } catch (erro) {
    toast(erro.message, 'erro');
  }
}

// ---------------- MENSAGENS ----------------

async function paginaMensagens(area) {
  tituloPainel(
    area,
    'Mensagens recebidas',
    'Veja as mensagens enviadas pelos clientes.'
  );

  const lista = el('div', {
    class: 'lista-mensagens-admin'
  });

  area.append(lista);

  try {
    const mensagens = await api('/api/mensagens');

    if (!mensagens.length) {
      lista.append(
        el('p', { class: 'sub' }, 'Nenhuma mensagem recebida.')
      );

      return;
    }

    mensagens.forEach(mensagem => {
      const data = new Date(mensagem.data).toLocaleString('pt-BR');

      const botoes = el('div', { class: 'botoes' });

      if (mensagem.telefone) {
        const numero = mensagem.telefone.replace(/\D/g, '');

        if (numero.length >= 10) {
          botoes.append(
            el('a', {
              class: 'btn peq zap',
              href: 'https://wa.me/' +
                (numero.startsWith('55') ? numero : '55' + numero),
              target: '_blank',
              rel: 'noopener'
            }, 'Responder no WhatsApp')
          );
        }
      }

      botoes.append(
        el('button', {
          class: 'btn peq perigo',
          type: 'button',
          onclick: async () => {
            if (!(await confirmar('Apagar esta mensagem?'))) return;

            try {
              await api('/api/mensagens/' + mensagem.id, {
                method: 'DELETE'
              });

              abrirPaginaAdmin('mensagens');
              toast('Mensagem apagada.');
            } catch (erro) {
              toast(erro.message, 'erro');
            }
          }
        }, 'Apagar')
      );

      lista.append(
        el('article', { class: 'msg admin-mensagem' },
          el('small', {}, data),
          el('h3', {}, mensagem.nome),
          el('p', {}, mensagem.telefone || 'Sem telefone'),
          el('p', {}, mensagem.mensagem),
          botoes
        )
      );
    });
  } catch (erro) {
    lista.append(
      el('p', { class: 'aviso erro' }, erro.message)
    );
  }
}

// ---------------- GERENCIAR SEÇÕES ----------------

function paginaSecoes(area) {
  tituloPainel(
    area,
    'Gerenciar seções',
    'Crie novas áreas para organizar outros produtos e serviços.'
  );

  const formulario = el('form', {
    class: 'admin-editor',
    id: 'formNovaSecao'
  });

  formulario.append(
    el('h2', {}, 'Criar nova seção'),

    el('label', {}, 'Nome da seção',
      el('input', {
        name: 'nome',
        required: '',
        maxlength: '50',
        placeholder: 'Ex.: Persianas'
      })
    ),

    el('label', {}, 'Descrição',
      el('textarea', {
        name: 'descricao',
        rows: '3',
        maxlength: '240',
        placeholder: 'Descrição da seção'
      })
    ),

    el('button', {
      class: 'btn zap',
      type: 'submit'
    }, 'Criar seção')
  );

  area.append(formulario);

  formulario.addEventListener('submit', async evento => {
    evento.preventDefault();

    const botao = formulario.querySelector('button');
    botao.disabled = true;

    try {
      await api('/api/sections', {
        method: 'POST',
        body: JSON.stringify({
          nome: formulario.nome.value,
          descricao: formulario.descricao.value
        })
      });

      formulario.reset();

      await carregarConteudo();

      toast('Seção criada!');
      abrirPaginaAdmin('secoes');
    } catch (erro) {
      toast(erro.message, 'erro');
    }

    botao.disabled = false;
  });

  const lista = el('div', {
    class: 'lista-itens-admin'
  });

  secoes
    .filter(secao => !SECOES_FIXAS.includes(secao.id))
    .forEach(secao => {
      lista.append(
        el('div', { class: 'item-admin' },
          el('div', { class: 'item-admin-info' },
            el('strong', {}, secao.nome),
            el('p', {}, secao.descricao || '')
          ),

          el('button', {
            class: 'btn peq perigo',
            type: 'button',
            onclick: async () => {
              if (!(await confirmar(
                'Excluir a seção "' + secao.nome +
                '" e todo o conteúdo dela?'
              ))) return;

              try {
                await api('/api/sections/' + secao.id, {
                  method: 'DELETE'
                });

                await carregarConteudo();

                toast('Seção excluída.');
                abrirPaginaAdmin('secoes');
              } catch (erro) {
                toast(erro.message, 'erro');
              }
            }
          }, 'Excluir seção')
        )
      );
    });

  area.append(
    el('h2', { class: 'admin-titulo-lista' }, 'Seções existentes'),
    lista
  );
}

// ---------------- CONTA ----------------

function atualizarConta() {
  const logado = !!sessao.role;
  const admin = sessao.role === 'admin';

  $('cfgUsuario').textContent = !logado
    ? 'Você não está logado.'
    : admin
      ? 'Logado como administrador.'
      : 'Olá, ' + sessao.nome + '!';

  $('btnEntrar').hidden = logado;
  $('btnSair').hidden = !logado;
  $('btnPainelAdmin').hidden = !admin;

  if (logado && !admin && !$('formContato').nome.value) {
    $('formContato').nome.value = sessao.nome;
  }

  if (!admin) {
    $('painelAdmin').hidden = true;
    $('principal').hidden = false;
  }

  desenharTodasSecoes();
}

function entrou(dados) {
  token = dados.token;

  try {
    localStorage.setItem('bv_token', token);
  } catch (e) {}

  sessao = {
    role: dados.role,
    nome: dados.nome
  };

  $('dlgLogin').close();

  abrirConfig(false);
  atualizarConta();

  if (dados.role === 'admin') {
    toast('Acesso administrativo liberado.');
    abrirPainelAdmin();
  } else {
    toast('Bem-vindo, ' + dados.nome + '!');
  }
}

async function sair() {
  try {
    await api('/api/logout', {
      method: 'POST'
    });
  } catch (e) {}

  token = null;
  sessao = { role: null };

  try {
    localStorage.removeItem('bv_token');
  } catch (e) {}

  abrirConfig(false);
  voltarSite();
  atualizarConta();

  toast('Você saiu da conta.');
}

async function verificarSessao() {
  if (!token) {
    atualizarConta();
    return;
  }

  try {
    sessao = await api('/api/me');
  } catch (e) {
    sessao = { role: null };
  }

  if (!sessao.role) {
    token = null;

    try {
      localStorage.removeItem('bv_token');
    } catch (e) {}
  }

  atualizarConta();

  if (sessao.role === 'admin') {
    abrirPainelAdmin();
  }
}

// ---------------- LOGIN E CADASTRO ----------------

function abrirLogin(aba = 'entrar') {
  mostrarAba(aba);
  abrirConfig(false);
  $('dlgLogin').showModal();
}

function mostrarAba(nome) {
  document.querySelectorAll('.aba').forEach(botao => {
    const ativa = botao.dataset.aba === nome;

    botao.classList.toggle('ativa', ativa);

    botao.setAttribute(
      'aria-selected',
      String(ativa)
    );
  });

  $('formLogin').hidden = nome !== 'entrar';
  $('formCadastro').hidden = nome !== 'cadastrar';

  $('tituloLogin').textContent =
    nome === 'entrar' ? 'Entrar' : 'Criar conta';
}

// ---------------- EVENTOS ----------------

// Menu mobile
$('btnMenu').addEventListener('click', () => {
  const aberto = $('menu').classList.toggle('aberto');

  $('btnMenu').setAttribute(
    'aria-expanded',
    String(aberto)
  );
});

$('menu').addEventListener('click', evento => {
  if (evento.target.closest('a')) {
    $('menu').classList.remove('aberto');

    $('btnMenu').setAttribute(
      'aria-expanded',
      'false'
    );
  }
});

// Configurações
$('btnConfig').addEventListener('click', () => {
  abrirConfig($('painelConfig').hidden);
});

document.addEventListener('click', evento => {
  if (
    !$('painelConfig').hidden &&
    !evento.target.closest('.config')
  ) {
    abrirConfig(false);
  }
});

document.querySelectorAll('.seg button').forEach(botao => {
  botao.addEventListener('click', () => {
    aplicarTema(botao.dataset.tema, true);
  });
});

// Conta
$('btnEntrar').addEventListener('click', () => {
  abrirLogin('entrar');
});

$('btnPainelAdmin').addEventListener('click', abrirPainelAdmin);
$('btnSair').addEventListener('click', sair);
$('btnSairPainel').addEventListener('click', sair);
$('btnVoltarSite').addEventListener('click', voltarSite);
$('btnVoltarMobile').addEventListener('click', voltarSite);

// Navegação da barra lateral
document.querySelectorAll('.admin-link[data-pagina]').forEach(botao => {
  botao.addEventListener('click', () => {
    abrirPaginaAdmin(botao.dataset.pagina);
  });
});

// Janela de login
$('fecharLogin').addEventListener('click', () => {
  $('dlgLogin').close();
});

$('dlgLogin').addEventListener('click', evento => {
  if (evento.target === $('dlgLogin')) {
    $('dlgLogin').close();
  }
});

document.querySelectorAll('.aba').forEach(botao => {
  botao.addEventListener('click', () => {
    mostrarAba(botao.dataset.aba);
  });
});

// Mostrar e ocultar senha
document.querySelectorAll('.ver-senha').forEach(botao => {
  botao.addEventListener('click', () => {
    const campo = botao.parentElement.querySelector('input');
    const mostrar = campo.type === 'password';

    campo.type = mostrar ? 'text' : 'password';
    botao.textContent = mostrar ? 'Ocultar' : 'Mostrar';
  });
});

// Login
$('formLogin').addEventListener('submit', async evento => {
  evento.preventDefault();

  const formulario = evento.currentTarget;
  const botao = formulario.querySelector('button[type="submit"]');

  botao.disabled = true;
  aviso('msgLogin', 'Entrando...');

  try {
    const dados = await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({
        usuario: formulario.usuario.value,
        senha: formulario.senha.value
      })
    });

    formulario.reset();
    aviso('msgLogin', '');

    entrou(dados);
  } catch (erro) {
    aviso('msgLogin', erro.message, 'erro');
  }

  botao.disabled = false;
});

// Cadastro
$('formCadastro').addEventListener('submit', async evento => {
  evento.preventDefault();

  const formulario = evento.currentTarget;
  const botao = formulario.querySelector('button[type="submit"]');

  botao.disabled = true;
  aviso('msgCadastro', 'Criando conta...');

  try {
    const dados = await api('/api/register', {
      method: 'POST',
      body: JSON.stringify({
        nome: formulario.nome.value,
        email: formulario.email.value,
        senha: formulario.senha.value
      })
    });

    formulario.reset();
    aviso('msgCadastro', '');

    entrou(dados);
  } catch (erro) {
    aviso('msgCadastro', erro.message, 'erro');
  }

  botao.disabled = false;
});

// Contato
$('formContato').addEventListener('submit', async evento => {
  evento.preventDefault();

  const formulario = evento.currentTarget;
  const botao = formulario.querySelector('button[type="submit"]');

  botao.disabled = true;
  aviso('msgContato', 'Enviando...');

  try {
    await api('/api/contato', {
      method: 'POST',
      body: JSON.stringify({
        nome: formulario.nome.value,
        telefone: formulario.telefone.value,
        mensagem: formulario.mensagem.value
      })
    });

    formulario.mensagem.value = '';

    aviso(
      'msgContato',
      'Mensagem enviada! Em breve entraremos em contato.',
      'ok'
    );

    toast('Mensagem enviada!');
  } catch (erro) {
    aviso('msgContato', erro.message, 'erro');
  }

  botao.disabled = false;
});

// Enviar pelo WhatsApp
$('btnZapForm').addEventListener('click', () => {
  const formulario = $('formContato');

  if (!formulario.mensagem.value.trim()) {
    aviso('msgContato', 'Escreva a mensagem primeiro.', 'erro');
    formulario.mensagem.focus();
    return;
  }

  const texto =
    'Olá, sou ' +
    (formulario.nome.value.trim() || 'cliente do site') +
    '. ' +
    formulario.mensagem.value.trim();

  window.open(
    'https://wa.me/' + ZAP + '?text=' + encodeURIComponent(texto),
    '_blank',
    'noopener'
  );
});

// ---------------- INICIALIZAÇÃO ----------------

let temaInicial = 'escuro';

try {
  temaInicial = localStorage.getItem('bv_tema') || 'escuro';
} catch (e) {}

aplicarTema(temaInicial, false);

carregarConteudo();
verificarSessao();
