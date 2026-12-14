const dadosIniciais = {
  produtos: [
    { nome: "Arroz 5 kg", preco: 450, quantidade: 24, minimo: 10 },
    { nome: "Óleo alimentar 1 L", preco: 140, quantidade: 6, minimo: 10 },
    { nome: "Açúcar 1 kg", preco: 95, quantidade: 40, minimo: 15 },
    { nome: "Farinha de milho 1 kg", preco: 75, quantidade: 3, minimo: 8 },
    { nome: "Sabão em barra", preco: 60, quantidade: 32, minimo: 12 }
  ],
  vendas: [
    { hora: "08:15", produto: "Arroz 5 kg", quantidade: 2, total: 900 },
    { hora: "10:40", produto: "Óleo alimentar 1 L", quantidade: 3, total: 420 },
    { hora: "12:05", produto: "Açúcar 1 kg", quantidade: 5, total: 475 }
  ],
  movimentos: [
    { descricao: "Venda: Arroz 5 kg", tipo: "Receita", valor: 900 },
    { descricao: "Venda: Óleo alimentar 1 L", tipo: "Receita", valor: 420 },
    { descricao: "Transporte de mercadoria", tipo: "Despesa", valor: 350 },
    { descricao: "Venda: Açúcar 1 kg", tipo: "Receita", valor: 475 }
  ]
};

// ===== 2. Guardar e ler (localStorage) =====
// localStorage só guarda texto, por isso usamos JSON
let dados = JSON.parse(localStorage.getItem("smartpme")) || dadosIniciais;

function guardar() {
  localStorage.setItem("smartpme", JSON.stringify(dados));
}

// ===== 3. Funções de ajuda =====
// Atalho para não repetir document.getElementById
function $(id) {
  return document.getElementById(id);
}

// 1795 passa a "1 795 MT"
function dinheiro(valor) {
  const sinal = valor < 0 ? "-" : "";
  const numero = String(Math.abs(valor)).replace(/\B(?=(\d{3})+$)/g, " ");
  return sinal + numero + " MT";
}

// Cria um elemento com texto (textContent não executa código escrito pelo utilizador)
function criar(tipo, texto, classe) {
  const elemento = document.createElement(tipo);
  elemento.textContent = texto;
  if (classe) elemento.className = classe;
  return elemento;
}

// Acrescenta uma linha a uma tabela e devolve essa linha
function novaLinha(tabela, valores) {
  const linha = document.createElement("tr");
  valores.forEach(function (valor) {
    linha.appendChild(criar("td", valor));
  });
  tabela.appendChild(linha);
  return linha;
}

// ===== 4. Mostrar tudo no ecrã =====
function mostrar() {
  // Stock, lista de produtos da venda e alertas
  $("tabelaStock").innerHTML = "";
  $("listaAlertas").innerHTML = "";
  $("vendaProduto").innerHTML = "";
  $("vendaProduto").add(new Option("Escolha um produto", ""));

  let emFalta = 0;

  dados.produtos.forEach(function (p) {
    const baixo = p.quantidade <= p.minimo;

    const linha = novaLinha($("tabelaStock"), [p.nome, dinheiro(p.preco), p.quantidade]);
    const celula = document.createElement("td");
    celula.appendChild(criar("span", baixo ? "Stock baixo" : "Disponível",
                             baixo ? "estado baixo" : "estado ok"));
    linha.appendChild(celula);

    $("vendaProduto").add(new Option(p.nome, p.nome));

    if (baixo) {
      emFalta++;
      const item = document.createElement("li");
      item.appendChild(criar("span", p.nome));
      item.appendChild(criar("span", "restam " + p.quantidade + " (mínimo " + p.minimo + ")"));
      $("listaAlertas").appendChild(item);
    }
  });

  if (emFalta === 0) {
    $("listaAlertas").appendChild(criar("li", "Nenhum produto em falta."));
  }

  // Histórico de vendas
  $("tabelaVendas").innerHTML = "";
  let totalVendas = 0;

  dados.vendas.forEach(function (v) {
    novaLinha($("tabelaVendas"), [v.hora, v.produto, v.quantidade, dinheiro(v.total)]);
    totalVendas += v.total;
  });

  // Movimentos financeiros
  $("tabelaMovimentos").innerHTML = "";
  let totalDespesas = 0;

  dados.movimentos.forEach(function (m) {
    const receita = m.tipo === "Receita";
    const linha = novaLinha($("tabelaMovimentos"), [m.descricao, m.tipo]);
    linha.appendChild(criar("td", (receita ? "+" : "-") + dinheiro(m.valor),
                            receita ? "positivo" : "negativo"));
    if (!receita) totalDespesas += m.valor;
  });

  // Cartões do painel
  const saldo = totalVendas - totalDespesas;
  $("totalVendas").textContent = dinheiro(totalVendas);
  $("totalDespesas").textContent = dinheiro(totalDespesas);
  $("saldo").textContent = dinheiro(saldo);
  $("saldo").className = saldo < 0 ? "valor negativo" : "valor positivo";
  $("totalAlertas").textContent = emFalta;
}

// ===== 5. Registar venda =====
$("formVenda").addEventListener("submit", function (e) {
  e.preventDefault(); // não recarrega a página

  const nome = $("vendaProduto").value;
  const quantidade = Number($("vendaQuantidade").value);
  const produto = dados.produtos.find(function (p) {
    return p.nome === nome;
  });

  if (quantidade > produto.quantidade) {
    alert("Stock insuficiente. Só restam " + produto.quantidade + ".");
    return;
  }

  const total = produto.preco * quantidade;
  const hora = new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });

  // Uma venda actualiza três coisas: stock, histórico e finanças
  produto.quantidade -= quantidade;
  dados.vendas.push({ hora: hora, produto: nome, quantidade: quantidade, total: total });
  dados.movimentos.push({ descricao: "Venda: " + nome, tipo: "Receita", valor: total });

  guardar();
  mostrar();
  $("formVenda").reset();
  $("painel").scrollIntoView();
  $("formDespesa").reset();
});

// ===== 6. Adicionar produto =====
$("formProduto").addEventListener("submit", function (e) {
  e.preventDefault();

  const nome = $("produtoNome").value.trim();
  const repetido = dados.produtos.some(function (p) {
    return p.nome.toLowerCase() === nome.toLowerCase();
  });

  if (nome === "" || repetido) {
    alert("Escreva um nome que ainda não exista.");
    return;
  }

  dados.produtos.push({
    nome: nome,
    preco: Number($("produtoPreco").value),
    quantidade: Number($("produtoQuantidade").value),
    minimo: Number($("produtoMinimo").value)
  });

  guardar();
  mostrar();
  $("formProduto").reset();
});

// ===== 7. Registar despesa =====
$("formDespesa").addEventListener("submit", function (e) {
  e.preventDefault();

  dados.movimentos.push({
    descricao: $("despesaDescricao").value,
    tipo: "Despesa",
    valor: Number($("despesaValor").value)
  });

  guardar();
  mostrar();
  $("formDespesa").reset();
});

// ===== 8. Quando a página abre =====
mostrar();
