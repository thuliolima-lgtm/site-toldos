
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;

const PUB = path.join(__dirname, 'public');
const DATA = path.join(__dirname, 'data');
const UP = path.join(PUB, 'uploads');
const DB_FILE = path.join(DATA, 'db.json');

const ADMIN_USER = process.env.ADMIN_USER || 'toldos_boavista';
const ADMIN_PASS = process.env.ADMIN_PASS || '241079';

fs.mkdirSync(UP, { recursive: true });
fs.mkdirSync(DATA, { recursive: true });

// ---------------- DADOS INICIAIS ----------------

const SECOES_INICIAIS = [
  'toldos',
  'servicos',
  'materiais'
];

const INICIAL = {
  users: [],
  mensagens: [],

  secoes: [
    {
      id: 'toldos',
      nome: 'Tipos de toldos',
      descricao: 'Nossos toldos são de mola automática. Fale com a gente para escolher o modelo e a cor que combinam com seu espaço.'
    },
    {
      id: 'servicos',
      nome: 'Serviços realizados',
      descricao: 'Alguns trabalhos que já fizemos. Toque na foto para ampliar.'
    },
    {
      id: 'materiais',
      nome: 'Materiais',
      descricao: 'Trabalhamos com tecidos, lonas e diversos materiais.'
    }
  ],

  content: {
    toldos: [
      {
        id: 't1',
        titulo: 'Toldo retrátil de mola automática',
        descricao: 'Abre e fecha com facilidade, sem precisar de manivela. Ótimo para varandas, garagens e áreas de lazer.',
        foto: ''
      },
      {
        id: 't2',
        titulo: 'Toldo para janelas e portas',
        descricao: 'Protege do sol e da chuva e ajuda a manter o ambiente mais fresco.',
        foto: ''
      },
      {
        id: 't3',
        titulo: 'Cobertura para garagem',
        descricao: 'Proteção para o carro e para a área externa da casa.',
        foto: ''
      }
    ],

    servicos: [
      {
        id: 's1',
        titulo: 'Reforma de sofás',
        descricao: 'Troca de tecido, espuma e reparos na estrutura.',
        foto: ''
      },
      {
        id: 's2',
        titulo: 'Reforma de poltronas e cadeiras',
        descricao: 'Deixamos como nova, com o material que você escolher.',
        foto: ''
      },
      {
        id: 's3',
        titulo: 'Instalação de toldos',
        descricao: 'Instalação em Alterosa e em toda a região.',
        foto: ''
      }
    ],

    materiais: [
      {
        id: 'm1',
        titulo: 'Suede',
        descricao: 'Macio e com boa aparência, muito usado em sofás e poltronas.',
        foto: ''
      },
      {
        id: 'm2',
        titulo: 'Veludo',
        descricao: 'Toque aconchegante e acabamento elegante.',
        foto: ''
      },
      {
        id: 'm3',
        titulo: 'Courino',
        descricao: 'Fácil de limpar e bem resistente.',
        foto: ''
      },
      {
        id: 'm4',
        titulo: 'Lona para toldos',
        descricao: 'Resistente ao sol e à chuva, em várias cores.',
        foto: ''
      }
    ]
  }
};

// ---------------- BANCO JSON ----------------

function carregar() {
  try {
    return JSON.parse(
      fs.readFileSync(DB_FILE, 'utf8')
    );
  } catch (erro) {
    fs.writeFileSync(
      DB_FILE,
      JSON.stringify(INICIAL, null, 2)
    );

    return JSON.parse(JSON.stringify(INICIAL));
  }
}

let db = carregar();

let precisaSalvar = false;

if (!Array.isArray(db.users)) {
  db.users = [];
  precisaSalvar = true;
}

if (!Array.isArray(db.mensagens)) {
  db.mensagens = [];
  precisaSalvar = true;
}

if (!Array.isArray(db.secoes)) {
  db.secoes = JSON.parse(
    JSON.stringify(INICIAL.secoes)
  );

  precisaSalvar = true;
}

if (!db.content || typeof db.content !== 'object') {
  db.content = {};
  precisaSalvar = true;
}

// Migração de Tecidos para Materiais
const secaoTecidos = db.secoes.find(
  secao => secao.id === 'tecidos'
);

if (secaoTecidos) {
  const itensAntigos = Array.isArray(db.content.tecidos)
    ? db.content.tecidos
    : [];

  const itensMateriais = Array.isArray(db.content.materiais)
    ? db.content.materiais
    : [];

  db.content.materiais = [
    ...itensMateriais,
    ...itensAntigos
  ];

  secaoTecidos.id = 'materiais';
  secaoTecidos.nome = 'Materiais';
  secaoTecidos.descricao =
    'Trabalhamos com tecidos, lonas e diversos materiais.';

  delete db.content.tecidos;

  precisaSalvar = true;
}

// Garante que as seções principais existam
for (const secaoInicial of INICIAL.secoes) {
  const existe = db.secoes.some(
    secao => secao.id === secaoInicial.id
  );

  if (!existe) {
    db.secoes.push(
      JSON.parse(JSON.stringify(secaoInicial))
    );

    precisaSalvar = true;
  }

  if (!Array.isArray(db.content[secaoInicial.id])) {
    db.content[secaoInicial.id] = [];

    precisaSalvar = true;
  }
}

// Garante uma lista para cada seção cadastrada
for (const secao of db.secoes) {
  if (!Array.isArray(db.content[secao.id])) {
    db.content[secao.id] = [];
    precisaSalvar = true;
  }
}

function salvar() {
  const temporario = DB_FILE + '.tmp';

  fs.writeFileSync(
    temporario,
    JSON.stringify(db, null, 2)
  );

  fs.renameSync(temporario, DB_FILE);
}

if (precisaSalvar) {
  salvar();
}

// ---------------- SENHAS ----------------

function hashSenha(
  senha,
  salt = crypto.randomBytes(16).toString('hex')
) {
  const hash = crypto.scryptSync(
    senha,
    salt,
    64
  ).toString('hex');

  return { salt, hash };
}

function confere(senha, salt, hash) {
  const calculado = crypto.scryptSync(
    senha,
    salt,
    64
  );

  const armazenado = Buffer.from(hash, 'hex');

  return (
    armazenado.length === calculado.length &&
    crypto.timingSafeEqual(calculado, armazenado)
  );
}

function igual(a, b) {
  const hashA = crypto.createHash('sha256')
    .update(String(a))
    .digest();

  const hashB = crypto.createHash('sha256')
    .update(String(b))
    .digest();

  return crypto.timingSafeEqual(hashA, hashB);
}

// ---------------- SESSÕES ----------------

const sessoes = new Map();

const DOZE_HORAS = 12 * 60 * 60 * 1000;

function novaSessao(dados) {
  const token = crypto.randomBytes(32).toString('hex');

  sessoes.set(token, {
    ...dados,
    exp: Date.now() + DOZE_HORAS
  });

  return token;
}

function sessaoDe(req) {
  const autorizacao = req.headers.authorization || '';

  const correspondencia = /^Bearer (.+)$/.exec(
    autorizacao
  );

  if (!correspondencia) return null;

  const sessao = sessoes.get(correspondencia[1]);

  if (!sessao) return null;

  if (sessao.exp < Date.now()) {
    sessoes.delete(correspondencia[1]);
    return null;
  }

  return sessao;
}

function exigirAdmin(sess, res) {
  if (!sess || sess.role !== 'admin') {
    json(res, 403, {
      erro: 'Somente o administrador pode realizar esta ação.'
    });

    return false;
  }

  return true;
}

// ---------------- LIMITE DE LOGIN ----------------

const tentativas = new Map();

function bloqueado(ip) {
  const tentativa = tentativas.get(ip);

  if (!tentativa) return false;

  if (Date.now() - tentativa.ini >= 15 * 60 * 1000) {
    tentativas.delete(ip);
    return false;
  }

  return tentativa.n >= 10;
}

function falhou(ip) {
  const tentativa = tentativas.get(ip);

  if (
    !tentativa ||
    Date.now() - tentativa.ini >= 15 * 60 * 1000
  ) {
    tentativas.set(ip, {
      n: 1,
      ini: Date.now()
    });
  } else {
    tentativa.n++;
  }
}

// ---------------- UTILIDADES HTTP ----------------

function json(res, status, objeto) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });

  res.end(JSON.stringify(objeto));
}

function lerCorpo(req, limite = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let tamanho = 0;
    const partes = [];
    let excedeu = false;

    req.on('data', parte => {
      tamanho += parte.length;

      if (tamanho > limite) {
        excedeu = true;
        reject(new Error('grande'));
        return;
      }

      partes.push(parte);
    });

    req.on('end', () => {
      if (excedeu) return;

      try {
        const texto = Buffer.concat(partes).toString('utf8');

        resolve(
          JSON.parse(texto || '{}')
        );
      } catch (erro) {
        reject(new Error('json'));
      }
    });

    req.on('error', reject);
  });
}

const txt = (valor, maximo) =>
  String(valor == null ? '' : valor)
    .trim()
    .slice(0, maximo);

// ---------------- FOTOS ----------------

function salvarFoto(dataUrl) {
  const correspondencia =
    /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
      dataUrl || ''
    );

  if (!correspondencia) return null;

  const buffer = Buffer.from(
    correspondencia[2],
    'base64'
  );

  if (!buffer.length || buffer.length > 6 * 1024 * 1024) {
    return null;
  }

  // Verifica a assinatura real do arquivo
  const tipo = correspondencia[1];

  const ehPNG =
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );

  const ehJPEG =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const ehWEBP =
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP';

  if (
    (tipo === 'png' && !ehPNG) ||
    (tipo === 'jpeg' && !ehJPEG) ||
    (tipo === 'webp' && !ehWEBP)
  ) {
    return null;
  }

  const extensao = tipo === 'jpeg' ? 'jpg' : tipo;

  const nome =
    crypto.randomBytes(12).toString('hex') +
    '.' +
    extensao;

  fs.writeFileSync(
    path.join(UP, nome),
    buffer
  );

  return 'uploads/' + nome;
}

function apagarFoto(foto) {
  if (!foto || !foto.startsWith('uploads/')) {
    return;
  }

  const nome = path.basename(foto);

  fs.unlink(
    path.join(UP, nome),
    () => {}
  );
}

// ---------------- API ----------------

async function api(req, res, url) {
  const ip = req.socket.remoteAddress || 'desconhecido';
  const rota = url.pathname;
  const sess = sessaoDe(req);

  try {

    // Conteúdo público
    if (
      req.method === 'GET' &&
      rota === '/api/content'
    ) {
      return json(res, 200, {
        secoes: db.secoes,
        content: db.content
      });
    }

    // Dados da sessão
    if (
      req.method === 'GET' &&
      rota === '/api/me'
    ) {
      return json(
        res,
        200,
        sess
          ? {
              role: sess.role,
              nome: sess.nome,
              email: sess.email || ''
            }
          : { role: null }
      );
    }

    // Criar conta de cliente
    if (
      req.method === 'POST' &&
      rota === '/api/register'
    ) {
      const b = await lerCorpo(req, 50 * 1024);

      const nome = txt(b.nome, 80);
      const email = txt(b.email, 120).toLowerCase();
      const senha = String(b.senha || '');

      if (nome.length < 2) {
        return json(res, 400, {
          erro: 'Digite seu nome.'
        });
      }

      if (!/^\S+@\S+\.\S+$/.test(email)) {
        return json(res, 400, {
          erro: 'E-mail inválido.'
        });
      }

      if (senha.length < 6) {
        return json(res, 400, {
          erro: 'A senha precisa ter pelo menos 6 caracteres.'
        });
      }

      if (db.users.some(u => u.email === email)) {
        return json(res, 400, {
          erro: 'Esse e-mail já está cadastrado.'
        });
      }

      const { salt, hash } = hashSenha(senha);

      db.users.push({
        id: crypto.randomUUID(),
        nome,
        email,
        salt,
        hash,
        criado: new Date().toISOString()
      });

      salvar();

      const token = novaSessao({
        role: 'user',
        nome,
        email
      });

      return json(res, 200, {
        token,
        role: 'user',
        nome
      });
    }

    // Login
    if (
      req.method === 'POST' &&
      rota === '/api/login'
    ) {
      if (bloqueado(ip)) {
        return json(res, 429, {
          erro: 'Muitas tentativas. Aguarde 15 minutos.'
        });
      }

      const b = await lerCorpo(req, 50 * 1024);

      const usuario = txt(b.usuario, 120);
      const senha = String(b.senha || '');

      // Administrador
      if (
        igual(usuario, ADMIN_USER) &&
        igual(senha, ADMIN_PASS)
      ) {
        tentativas.delete(ip);

        const token = novaSessao({
          role: 'admin',
          nome: 'Administrador'
        });

        return json(res, 200, {
          token,
          role: 'admin',
          nome: 'Administrador'
        });
      }

      // Cliente
      const usuarioNormal = db.users.find(
        u => u.email === usuario.toLowerCase()
      );

      if (
        usuarioNormal &&
        confere(senha, usuarioNormal.salt, usuarioNormal.hash)
      ) {
        tentativas.delete(ip);

        const token = novaSessao({
          role: 'user',
          nome: usuarioNormal.nome,
          email: usuarioNormal.email
        });

        return json(res, 200, {
          token,
          role: 'user',
          nome: usuarioNormal.nome
        });
      }

      falhou(ip);

      return json(res, 401, {
        erro: 'Usuário ou senha incorretos.'
      });
    }

    // Logout
    if (
      req.method === 'POST' &&
      rota === '/api/logout'
    ) {
      const autorizacao = /^Bearer (.+)$/.exec(
        req.headers.authorization || ''
      );

      if (autorizacao) {
        sessoes.delete(autorizacao[1]);
      }

      return json(res, 200, { ok: true });
    }

    // Enviar mensagem de contato
    if (
      req.method === 'POST' &&
      rota === '/api/contato'
    ) {
      const b = await lerCorpo(req, 50 * 1024);

      const nome = txt(b.nome, 80);
      const telefone = txt(b.telefone, 30);
      const mensagem = txt(b.mensagem, 1500);

      if (nome.length < 2 || mensagem.length < 3) {
        return json(res, 400, {
          erro: 'Preencha nome e mensagem.'
        });
      }

      db.mensagens.unshift({
        id: crypto.randomUUID(),
        nome,
        telefone,
        mensagem,
        data: new Date().toISOString()
      });

      db.mensagens = db.mensagens.slice(0, 500);

      salvar();

      return json(res, 200, { ok: true });
    }

    // Criar seção
    if (
      req.method === 'POST' &&
      rota === '/api/sections'
    ) {
      if (!exigirAdmin(sess, res)) return;

      const b = await lerCorpo(req, 50 * 1024);

      const nome = txt(b.nome, 50);

      if (nome.length < 2) {
        return json(res, 400, {
          erro: 'O nome precisa ter pelo menos 2 caracteres.'
        });
      }

      const idBase = nome
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 35);

      if (!idBase) {
        return json(res, 400, {
          erro: 'Nome de seção inválido.'
        });
      }

      let id = idBase;
      let numero = 2;

      while (db.secoes.some(s => s.id === id)) {
        id = idBase + '-' + numero++;
      }

      const secao = {
        id,
        nome,
        descricao: txt(b.descricao, 240)
      };

      db.secoes.push(secao);
      db.content[id] = [];

      salvar();

      return json(res, 200, secao);
    }

    // Excluir seção
    const mSecao = /^\/api\/sections\/([a-z0-9-]+)$/.exec(rota);

    if (
      req.method === 'DELETE' &&
      mSecao
    ) {
      if (!exigirAdmin(sess, res)) return;

      const id = mSecao[1];

      if (SECOES_INICIAIS.includes(id)) {
        return json(res, 400, {
          erro: 'As seções principais não podem ser removidas.'
        });
      }

      const indice = db.secoes.findIndex(
        s => s.id === id
      );

      if (indice < 0) {
        return json(res, 404, {
          erro: 'Seção não encontrada.'
        });
      }

      (db.content[id] || []).forEach(item => {
        apagarFoto(item.foto);
      });

      db.secoes.splice(indice, 1);
      delete db.content[id];

      salvar();

      return json(res, 200, { ok: true });
    }

    // Adicionar, editar ou excluir conteúdo
    const mCont = /^\/api\/content\/([a-z0-9-]+)(?:\/([\w-]+))?$/.exec(rota);

    if (
      mCont &&
      ['POST', 'PUT', 'DELETE'].includes(req.method)
    ) {
      if (!exigirAdmin(sess, res)) return;

      const secao = mCont[1];
      const idItem = mCont[2];

      if (!db.secoes.some(s => s.id === secao)) {
        return json(res, 404, {
          erro: 'Seção não existe.'
        });
      }

      // Adicionar
      if (
        req.method === 'POST' &&
        !idItem
      ) {
        const b = await lerCorpo(req);

        const titulo = txt(b.titulo, 80);
        const descricao = txt(b.descricao, 400);

        if (!titulo) {
          return json(res, 400, {
            erro: 'Coloque um título.'
          });
        }

        let foto = '';

        if (b.foto) {
          foto = salvarFoto(b.foto);

          if (!foto) {
            return json(res, 400, {
              erro: 'Foto inválida. Use JPG, PNG ou WEBP.'
            });
          }
        }

        const item = {
          id: crypto.randomBytes(6).toString('hex'),
          titulo,
          descricao,
          foto
        };

        db.content[secao].push(item);

        salvar();

        return json(res, 200, item);
      }

      // Editar
      if (
        req.method === 'PUT' &&
        idItem
      ) {
        const b = await lerCorpo(req);

        const item = db.content[secao].find(
          x => x.id === idItem
        );

        if (!item) {
          return json(res, 404, {
            erro: 'Conteúdo não encontrado.'
          });
        }

        const titulo = txt(b.titulo, 80);
        const descricao = txt(b.descricao, 400);

        if (!titulo) {
          return json(res, 400, {
            erro: 'Coloque um título.'
          });
        }

        let foto = item.foto || '';

        if (b.foto) {
          const novaFoto = salvarFoto(b.foto);

          if (!novaFoto) {
            return json(res, 400, {
              erro: 'Foto inválida. Use JPG, PNG ou WEBP.'
            });
          }

          apagarFoto(item.foto);

          foto = novaFoto;
        }

        item.titulo = titulo;
        item.descricao = descricao;
        item.foto = foto;

        salvar();

        return json(res, 200, item);
      }

      // Excluir
      if (
        req.method === 'DELETE' &&
        idItem
      ) {
        const indice = db.content[secao].findIndex(
          x => x.id === idItem
        );

        if (indice < 0) {
          return json(res, 404, {
            erro: 'Item não encontrado.'
          });
        }

        const removido = db.content[secao].splice(
          indice,
          1
        )[0];

        apagarFoto(removido.foto);

        salvar();

        return json(res, 200, { ok: true });
      }
    }

    // Listar mensagens - somente admin
    if (
      req.method === 'GET' &&
      rota === '/api/mensagens'
    ) {
      if (!exigirAdmin(sess, res)) return;

      return json(res, 200, db.mensagens);
    }

    // Excluir mensagem - somente admin
    const mMensagem = /^\/api\/mensagens\/([\w-]+)$/.exec(rota);

    if (
      req.method === 'DELETE' &&
      mMensagem
    ) {
      if (!exigirAdmin(sess, res)) return;

      db.mensagens = db.mensagens.filter(
        mensagem => mensagem.id !== mMensagem[1]
      );

      salvar();

      return json(res, 200, { ok: true });
    }

    return json(res, 404, {
      erro: 'Endereço não encontrado.'
    });

  } catch (erro) {
    if (erro.message === 'grande') {
      return json(res, 413, {
        erro: 'Arquivo muito grande.'
      });
    }

    if (erro.message === 'json') {
      return json(res, 400, {
        erro: 'Requisição inválida.'
      });
    }

    console.error(erro);

    return json(res, 500, {
      erro: 'Erro interno no servidor.'
    });
  }
}

// ---------------- ARQUIVOS DO SITE ----------------

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function estatico(req, res, url) {
  let caminho;

  try {
    caminho = decodeURIComponent(url.pathname);
  } catch (e) {
    res.writeHead(400);
    return res.end('Endereço inválido');
  }

  if (caminho === '/') {
    caminho = '/index.html';
  }

  const arquivo = path.resolve(
    PUB,
    '.' + caminho
  );

  if (
    arquivo !== PUB &&
    !arquivo.startsWith(PUB + path.sep)
  ) {
    res.writeHead(403);
    return res.end('Proibido');
  }

  fs.readFile(arquivo, (erro, dados) => {
    if (erro) {
      res.writeHead(404, {
        'Content-Type': 'text/plain; charset=utf-8'
      });

      return res.end('Página não encontrada');
    }

    res.writeHead(200, {
      'Content-Type':
        MIME[path.extname(arquivo).toLowerCase()] ||
        'application/octet-stream',

      'X-Content-Type-Options': 'nosniff'
    });

    res.end(dados);
  });
}

// ---------------- INICIAR SERVIDOR ----------------

http.createServer((req, res) => {
  const url = new URL(
    req.url,
    'http://localhost'
  );

  if (url.pathname.startsWith('/api/')) {
    return api(req, res, url);
  }

  estatico(req, res, url);
}).listen(PORT, () => {
  console.log(
    'Site no ar: http://localhost:' + PORT
  );
});
