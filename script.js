import { loginGoogle, salvarTransacao, carregarTransacoes } from './firebase.js';

let user;
let dados = [];
let meta = 500;

window.login = async () => {
  let res = await loginGoogle();
  user = res.user;
  carregar();
};

async function carregar() {
  dados = await carregarTransacoes(user.uid);
  dados.forEach(render);
  atualizar();
}

function abrirImport() {
  document.getElementById("modal").style.display = "flex";
}

function fecharImport() {
  document.getElementById("modal").style.display = "none";
}

function detectarCategoria(nome) {
  nome = nome.toLowerCase();

  if (nome.includes("mercado")) return "Alimentação";
  if (nome.includes("uber")) return "Transporte";
  if (nome.includes("netflix")) return "Assinatura";

  return "Outros";
}

window.importar = function(tipo) {
  let file = document.getElementById(
    tipo === "cartao" ? "fileCartao" : "fileConta"
  ).files[0];

  let reader = new FileReader();

  reader.onload = async function(e) {
    let linhas = e.target.result.split("\n");

    for (let linha of linhas) {
      let [nome, valor] = linha.split(",");
      valor = parseFloat(valor);

      if (tipo === "cartao") valor = -Math.abs(valor);

      let categoria = detectarCategoria(nome);

      let obj = { nome, valor, categoria };

      dados.push(obj);
      render(obj);
      await salvarTransacao(user.uid, obj);
    }

    atualizar();
  };

  reader.readAsText(file);
};

function render(d) {
  let div = document.createElement("div");
  div.className = "item";
  div.innerHTML = `
    <strong>${d.nome}</strong><br>
    ${d.categoria}<br>
    <b>R$ ${d.valor}</b>
  `;
  document.getElementById("lista").appendChild(div);
}

function atualizar() {
  let receita = 0, despesa = 0;

  dados.forEach(d => {
    if (d.valor > 0) receita += d.valor;
    else despesa += d.valor;
  });

  let saldo = receita + despesa;

  document.getElementById("receita").innerText = receita.toFixed(2);
  document.getElementById("despesa").innerText = despesa.toFixed(2);
  document.getElementById("saldo").innerText = saldo.toFixed(2);

  atualizarFatura();
  verificarMeta();
  gerarGrafico();
}

function atualizarFatura() {
  let fatura = 0;

  dados.forEach(d => {
    if (d.valor < 0) fatura += Math.abs(d.valor);
  });

  document.getElementById("fatura").innerText = "R$ " + fatura.toFixed(2);
}

function verificarMeta() {
  let gasto = 0;

  dados.forEach(d => {
    if (d.valor < 0) gasto += Math.abs(d.valor);
  });

  if (gasto > meta) {
    alert("⚠️ Você ultrapassou sua meta!");
  }
}

function gerarGrafico() {
  let categorias = {};

  dados.forEach(d => {
    if (d.valor < 0) {
      categorias[d.categoria] = (categorias[d.categoria] || 0) + Math.abs(d.valor);
    }
  });

  new Chart(document.getElementById("grafico"), {
    type: "doughnut",
    data: {
      labels: Object.keys(categorias),
      datasets: [{
        data: Object.values(categorias)
      }]
    }
  });
}