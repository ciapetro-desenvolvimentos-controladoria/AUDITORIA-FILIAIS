import { Fragment, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, ChevronDown, ChevronUp, Dices, Info, Loader2, MapPin, RefreshCw, Search,
  Truck, XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SeloStatus, type TomStatus } from '@/components/ui/LayoutPagina';
import {
  AreaTexto, BotaoAdicionar, BotaoRemover, CabecalhoPapel, CLASSE_BOTAO_FILTRO, CLASSE_BOTAO_PRIMARIO, CLASSE_CONTROLE, Divisor,
  Entrada, Grade, RodapePapel, Secao, Selecao, Subtitulo, useAviso,
} from '../componentes';
import { Tabela, Td, Th } from '../tabela';
import { obterAuditoria, obterPapel, salvarPapel } from '../armazenamento';
import { novaSemente, sortearPorGrupo } from '../amostragem';
import { codigoEmpresaDaAuditoria } from '../empresas';
import { formatarData } from '../formatacao';
import {
  buscarDetalheOc, buscarOcs, formatarDataHora, formatarDuracao, minutosEntre, momentoInformado, POSICAO_CARREGADO, POSICAO_CHEGOU,
  ROTULO_TIPO_OC, TIPOS_OC, type DetalheOc, type OcSispetro, type PosicaoLancada, type TipoOc,
} from '../ocs';

type PosicaoOC = {
  id: number;
  oc: string;
  carregado: string;
  chegouDestino: string;
  horarioPreenchimento: string;
  observacoes: string;
  /** OC sorteada no Sispetro (só nas linhas que vieram do sorteio). */
  ocSispetro?: OcSispetro;
  /** Última leitura do Sispetro aberta pelo botão "Ver no Sispetro" (fica gravada como evidência). */
  detalhe?: DetalheOc;
};

/** Registro do sorteio, gravado para comprovar como a amostra foi tirada. */
type SorteioOcs = {
  codEmpresa: number;
  de: string;
  ate: string;
  semente: number;
  porTipo: number;
  populacao: Record<TipoOc, number>;
  avisos: string[];
  sorteadoEm: string;
};

/** Formato gravado (mesmo da versão anterior, chave auditoria_<id>_pt07, + o sorteio). */
type DadosPT07 = {
  sorteio?: SorteioOcs | null;
  posicoes: PosicaoOC[];
  periodoInicio: string;
  periodoFim: string;
  resultado: string;
  observacoes: string;
  providenciaAplicada: string;
  status: 'rascunho' | 'finalizado';
};

const QUANTIDADE_PADRAO_OCS = 30;
const OCS_POR_TIPO = 15;

const OPCOES_RESULTADO_PT07 = ['De acordo', 'Parcialmente de acordo', 'Desacordo'];

const criarPosicao = (id: number): PosicaoOC => ({
  id,
  oc: '',
  carregado: '',
  chegouDestino: '',
  horarioPreenchimento: '',
  observacoes: '',
});

const criarPosicoes = (quantidade: number): PosicaoOC[] =>
  Array.from({ length: quantidade }, (_, index) => criarPosicao(index + 1));

const ehCorreto = (valor: string): boolean => {
  const normalizado = valor.trim().toLowerCase();
  return normalizado === 'sim' || normalizado === 'ok';
};

const calcularPercentual = (corretos: number, total: number): string => {
  if (total === 0) return '0%';
  return `${((corretos / total) * 100).toFixed(2).replace('.', ',')}%`;
};

/* ── Painel "Ver no Sispetro" ─────────────────────────────────────────────── */

/** Uma constatação do painel: texto + tom (só informa; quem decide SIM/NÃO é o auditor). */
type Fato = { tom: TomStatus; texto: string };

const ultimaPosicao = (posicoes: PosicaoLancada[], codigo: string) =>
  [...posicoes].reverse().find(p => p.codigo === codigo) ?? null;

/** Fatos de uma posição (carregado ou chegou): lançada? quando foi informada e digitada? */
function fatosDaPosicao(p: PosicaoLancada | null, nome: string): Fato[] {
  if (!p) return [{ tom: 'erro', texto: `Sem a posição "${nome}" lançada na OC.` }];
  const atraso = minutosEntre(momentoInformado(p), p.digitadaEm);
  const fatos: Fato[] = [];
  if (atraso === null) fatos.push({ tom: 'neutro', texto: 'Sem data/hora para comparar.' });
  else if (atraso < 0) fatos.push({ tom: 'atencao', texto: `Digitada ${formatarDuracao(atraso)} ANTES do horário informado.` });
  else if (atraso >= 24 * 60) fatos.push({ tom: 'erro', texto: `Digitada ${formatarDuracao(atraso)} depois do horário informado.` });
  else if (atraso >= 60) fatos.push({ tom: 'atencao', texto: `Digitada ${formatarDuracao(atraso)} depois do horário informado.` });
  else fatos.push({ tom: 'ok', texto: `Digitada ${atraso < 1 ? 'no mesmo momento' : `${formatarDuracao(atraso)} depois`} do horário informado.` });
  return fatos;
}

const ESTILO_FATO: Record<TomStatus, { classe: string; Icone: typeof Info }> = {
  ok:      { Icone: CheckCircle2,  classe: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300' },
  atencao: { Icone: AlertTriangle, classe: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300' },
  erro:    { Icone: XCircle,       classe: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300' },
  neutro:  { Icone: Info,          classe: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300' },
  info:    { Icone: Info,          classe: 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300' },
};

/** Lista de constatações: uma por linha, largura total, com ícone do tom. */
function ListaFatos({ fatos }: { fatos: Fato[] }) {
  if (fatos.length === 0) return null;
  return (
    <ul className="mt-auto space-y-1.5 pt-1">
      {fatos.map(f => {
        const { Icone, classe } = ESTILO_FATO[f.tom];
        return (
          <li key={f.texto} className={cn('flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold leading-snug', classe)}>
            <Icone size={14} className="mt-px shrink-0" aria-hidden />
            <span>{f.texto}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Pares rótulo / valor alinhados. */
function Campos({ itens }: { itens: [string, React.ReactNode, boolean?][] }) {
  return (
    <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1 text-sm">
      {itens.map(([rotulo, valor, destaque]) => (
        <Fragment key={rotulo}>
          <dt className="text-slate-500 dark:text-slate-400">{rotulo}</dt>
          <dd className={destaque ? 'numeros-tabulares font-bold text-slate-900 dark:text-slate-50' : 'text-slate-700 dark:text-slate-200'}>{valor}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

function Cartao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">{titulo}</p>
      {children}
    </div>
  );
}

function LinhaPosicao({ titulo, p, fatos }: { titulo: string; p: PosicaoLancada | null; fatos: Fato[] }) {
  return (
    <Cartao titulo={titulo}>
      {p && (
        <Campos itens={[
          ['Informada', formatarDataHora(momentoInformado(p)), true],
          ['Digitada em', formatarDataHora(p.digitadaEm), true],
          ['Por', p.usuario || '-'],
        ]} />
      )}
      <ListaFatos fatos={fatos} />
    </Cartao>
  );
}

function PainelOc({ detalhe, carregando, erro, aoAtualizar }: {
  detalhe?: DetalheOc; carregando: boolean; erro: string | null; aoAtualizar: () => void;
}) {
  if (!detalhe) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        {carregando ? <><Loader2 size={15} className="animate-spin" /> Consultando o Sispetro...</> : erro
          ? <span role="alert" className="font-medium text-rose-600 dark:text-rose-400">{erro}</span> : null}
      </div>
    );
  }
  const { oc, posicoes, notas } = detalhe;
  const carregado = ultimaPosicao(posicoes, POSICAO_CARREGADO);
  const chegou = ultimaPosicao(posicoes, POSICAO_CHEGOU);
  const fatosCarregado = fatosDaPosicao(carregado, 'Carregado (4)');
  const fatosChegou = fatosDaPosicao(chegou, 'Chegou no destino (5)');
  if (carregado && chegou) {
    const viagem = minutosEntre(momentoInformado(carregado), momentoInformado(chegou));
    if (viagem !== null && viagem < 0) fatosChegou.push({ tom: 'erro', texto: 'Chegada informada antes do carregamento.' });
    else if (viagem !== null) fatosChegou.push({ tom: 'neutro', texto: `Viagem de ${formatarDuracao(viagem)} (carregado → chegou).` });
  }

  // Horário de preenchimento: posições contra a inclusão da nota (encerramento da OC).
  const encerramento = notas.map(n => n.incluidaEm).filter(Boolean).sort()[0] ?? '';
  const fatosPreenchimento: Fato[] = [];
  if (!encerramento) fatosPreenchimento.push({ tom: 'atencao', texto: 'Nenhuma nota ligada à OC: sem horário de encerramento.' });
  else {
    for (const [nome, p] of [['Carregado', carregado], ['Chegou no destino', chegou]] as const) {
      if (!p) continue;
      const depois = minutosEntre(encerramento, p.digitadaEm);
      if (depois !== null && depois > 0) {
        fatosPreenchimento.push({ tom: 'erro', texto: `"${nome}" digitada ${formatarDuracao(depois)} DEPOIS da inclusão da nota.` });
      } else if (depois !== null) {
        fatosPreenchimento.push({ tom: 'ok', texto: `"${nome}" digitada antes da inclusão da nota.` });
      }
    }
    if (chegou) {
      const ateNota = minutosEntre(momentoInformado(chegou), encerramento);
      if (ateNota !== null && ateNota >= 0) fatosPreenchimento.push({ tom: 'neutro', texto: `Nota incluída ${formatarDuracao(ateNota)} depois da chegada informada.` });
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-black text-slate-900 dark:text-slate-50">OC {oc.numeroOc}</span>
            <SeloStatus tom={oc.tipo === 'T' ? 'info' : 'neutro'}>{ROTULO_TIPO_OC[oc.tipo as TipoOc] ?? oc.tipo}</SeloStatus>
          </div>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} className="text-slate-400" aria-hidden />
              {oc.depositoOrigemNome || oc.depositoOrigem || '?'}
              {(oc.depositoDestinoNome || oc.depositoDestino) && <><ArrowRight size={13} className="text-slate-400" aria-hidden />{oc.depositoDestinoNome || oc.depositoDestino}</>}
            </span>
            <span className="inline-flex items-center gap-1.5"><Truck size={14} className="text-slate-400" aria-hidden />{oc.placa || 'sem placa'}</span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock size={14} className="text-slate-400" aria-hidden />
              Incluída em <b className="numeros-tabulares">{formatarDataHora(oc.dataInclusao)}</b> por {oc.usuario || '-'}
            </span>
          </p>
        </div>
        <button type="button" onClick={aoAtualizar} disabled={carregando} className={CLASSE_BOTAO_FILTRO}>
          {carregando ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Atualizar do Sispetro
        </button>
      </div>
      {erro && <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">{erro}</p>}

      <div className="grid gap-3 lg:grid-cols-3">
        <LinhaPosicao titulo="Carregado (posição 4)" p={carregado} fatos={fatosCarregado} />
        <LinhaPosicao titulo="Chegou no destino (posição 5)" p={chegou} fatos={fatosChegou} />
        <Cartao titulo="Horário de preenchimento · encerramento (nota)">
          {notas.map(n => (
            <Campos key={`${n.codEmpresa}-${n.numeroNf}-${n.serie}`} itens={[
              ['Nota', <><b className="numeros-tabulares">NF {n.numeroNf}</b> · {n.es === 'E' ? 'entrada' : 'saída'} · emissão {formatarData(n.dataNf.slice(0, 10))}</>],
              ['Incluída em', formatarDataHora(n.incluidaEm), true],
              ['Por', n.usuario || '-'],
            ]} />
          ))}
          <ListaFatos fatos={fatosPreenchimento} />
        </Cartao>
      </div>

      {posicoes.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-bold text-slate-600 dark:text-slate-300">Todas as posições lançadas ({posicoes.length})</summary>
          <Tabela className="mt-2 shadow-none">
            <thead>
              <tr><Th>Posição</Th><Th>Informada</Th><Th>Digitada em</Th><Th>Usuário</Th></tr>
            </thead>
            <tbody>
              {posicoes.map(p => (
                <tr key={`${p.codigo}-${p.digitadaEm}`}>
                  <Td className="py-2">{p.codigo} · {p.descricao}</Td>
                  <Td className="numeros-tabulares py-2">{formatarDataHora(momentoInformado(p))}</Td>
                  <Td className="numeros-tabulares py-2">{formatarDataHora(p.digitadaEm)}</Td>
                  <Td className="py-2">{p.usuario}</Td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        </details>
      )}
      <p className="text-xs text-slate-400">Lido do Sispetro em {formatarDataHora(detalhe.consultadoEm)}. Os selos só informam; a conclusão (SIM/OK) é do auditor.</p>
    </div>
  );
}

/* ── Tela ─────────────────────────────────────────────────────────────────── */

export default function PT07() {
  const { id } = useParams();
  const aviso = useAviso();

  // Carrega uma vez o que já foi salvo (mesmas regras do código anterior: só aplica campos preenchidos).
  const [salvo] = useState(() => (id ? obterPapel<Partial<DadosPT07>>(id, 7) : null));
  const [auditoria] = useState(() => (id ? obterAuditoria(id) : null));

  const [posicoes, setPosicoes] = useState<PosicaoOC[]>(() => {
    const posicoesSalvas = salvo?.posicoes;
    return Array.isArray(posicoesSalvas) && posicoesSalvas.length > 0 ? posicoesSalvas : criarPosicoes(QUANTIDADE_PADRAO_OCS);
  });
  const [periodoInicio, setPeriodoInicio] = useState(salvo?.periodoInicio || auditoria?.periodoInicio || '');
  const [periodoFim, setPeriodoFim] = useState(salvo?.periodoFim || auditoria?.periodoFim || '');
  const [resultado, setResultado] = useState(salvo?.resultado || 'De acordo');
  const [observacoes, setObservacoes] = useState(salvo?.observacoes || '');
  const [providenciaAplicada, setProvidenciaAplicada] = useState(salvo?.providenciaAplicada || '');

  const [sorteio, setSorteio] = useState<SorteioOcs | null>(salvo?.sorteio ?? null);
  const [sorteando, setSorteando] = useState(false);
  const [erroSorteio, setErroSorteio] = useState<string | null>(null);
  const [aberta, setAberta] = useState<number | null>(null);
  const [carregandoOc, setCarregandoOc] = useState<number | null>(null);
  const [erroOc, setErroOc] = useState<{ id: number; mensagem: string } | null>(null);

  const codEmpresa = codigoEmpresaDaAuditoria(auditoria);
  const periodoInvalido = periodoInicio !== '' && periodoFim !== '' && periodoInicio > periodoFim;
  const podeSortear = codEmpresa !== null && periodoInicio !== '' && periodoFim !== '' && !periodoInvalido && !sorteando;

  const atualizarPosicao = (posicaoId: number, campo: keyof PosicaoOC, valor: string) => {
    setPosicoes(atual => atual.map(posicao => (posicao.id === posicaoId ? { ...posicao, [campo]: valor } : posicao)));
  };

  const adicionarPosicao = () => {
    const novoId = posicoes.length > 0 ? Math.max(...posicoes.map(posicao => posicao.id)) + 1 : 1;
    setPosicoes(atual => [...atual, criarPosicao(novoId)]);
  };

  const removerPosicao = (posicaoId: number) => {
    setPosicoes(atual => atual.filter(posicao => posicao.id !== posicaoId));
  };

  const sortear = async () => {
    if (!podeSortear || codEmpresa === null) return;
    const jaConferido = posicoes.some(p => p.carregado || p.chegouDestino || p.horarioPreenchimento || p.observacoes || (!p.ocSispetro && p.oc));
    if ((sorteio || jaConferido)
      && !window.confirm('Sortear de novo substitui a amostra de OCs e apaga o que já foi conferido nela. Continuar?')) return;
    setSorteando(true);
    setErroSorteio(null);
    try {
      const ocs = await buscarOcs(codEmpresa, periodoInicio, periodoFim);
      const semente = novaSemente();
      const { itens, populacao } = sortearPorGrupo(ocs, oc => oc.tipo as TipoOc, TIPOS_OC, OCS_POR_TIPO, semente);
      const avisos: string[] = [];
      for (const t of TIPOS_OC) {
        if (populacao[t] < OCS_POR_TIPO) {
          avisos.push(`${ROTULO_TIPO_OC[t]}: ${populacao[t] === 0 ? 'nenhuma OC' : `só ${populacao[t]} ${populacao[t] === 1 ? 'OC' : 'OCs'}`} no período (mínimo ${OCS_POR_TIPO})${populacao[t] ? '; entraram todas' : ''}.`);
        }
      }
      if (itens.length < OCS_POR_TIPO * TIPOS_OC.length) avisos.push(`A amostra ficou com ${itens.length} de ${OCS_POR_TIPO * TIPOS_OC.length} OCs.`);
      setPosicoes(itens.map((oc, i) => ({ ...criarPosicao(i + 1), oc: oc.numeroOc, ocSispetro: oc })));
      setSorteio({ codEmpresa, de: periodoInicio, ate: periodoFim, semente, porTipo: OCS_POR_TIPO, populacao, avisos, sorteadoEm: new Date().toISOString() });
      setAberta(null);
      aviso.mostrar(`Amostra sorteada: ${itens.length} OCs. Salve o PT07 para gravar.`);
    } catch (e) {
      setErroSorteio(e instanceof Error ? e.message : 'Erro ao consultar o Sispetro.');
    } finally {
      setSorteando(false);
    }
  };

  /** Busca (ou atualiza) no Sispetro as posições e notas da OC da linha. */
  const consultarOc = async (linha: PosicaoOC) => {
    if (codEmpresa === null || !linha.oc.trim()) return;
    setCarregandoOc(linha.id);
    setErroOc(null);
    try {
      const detalhe = await buscarDetalheOc(codEmpresa, linha.oc.trim());
      setPosicoes(atual => atual.map(p => (p.id === linha.id ? { ...p, detalhe } : p)));
    } catch (e) {
      setErroOc({ id: linha.id, mensagem: e instanceof Error ? e.message : 'Erro ao consultar o Sispetro.' });
    } finally {
      setCarregandoOc(null);
    }
  };

  const alternarPainel = (linha: PosicaoOC) => {
    if (aberta === linha.id) { setAberta(null); return; }
    setAberta(linha.id);
    if (!linha.detalhe) void consultarOc(linha);
  };

  // Cada critério possui sua própria totalidade e percentual.
  // Não existe percentual geral somando os três critérios.
  const totalOCs = posicoes.length;
  const corretosCarregado = posicoes.filter(posicao => ehCorreto(posicao.carregado)).length;
  const corretosDestino = posicoes.filter(posicao => ehCorreto(posicao.chegouDestino)).length;
  const corretosHorario = posicoes.filter(posicao => ehCorreto(posicao.horarioPreenchimento)).length;
  const amostraSorteada = posicoes.some(p => p.ocSispetro);

  const resumo = [
    { criterio: 'Carregado', corretos: corretosCarregado },
    { criterio: 'Chegou ao Destino', corretos: corretosDestino },
    { criterio: 'Horário de Preenchimento', corretos: corretosHorario },
  ];

  const salvar = (status: 'rascunho' | 'finalizado') => {
    if (!id) return;
    const dados: DadosPT07 = {
      sorteio,
      posicoes,
      periodoInicio,
      periodoFim,
      resultado,
      observacoes,
      providenciaAplicada,
      status,
    };
    salvarPapel(id, 7, dados);
    aviso.mostrar(status === 'rascunho' ? 'PT07 salvo como rascunho.' : 'PT07 finalizado.');
  };

  return (
    <>
      <CabecalhoPapel idAuditoria={id} numero={7} descricao="Conferência Posição OC" />

      {/* 1. Período */}
      <Secao numero={1} titulo="Período Analisado">
        <Grade colunas={2}>
          <Entrada rotulo="Data inicial" type="date" valor={periodoInicio} aoMudar={setPeriodoInicio} />
          <Entrada rotulo="Data final" type="date" valor={periodoFim} aoMudar={setPeriodoFim} />
        </Grade>
        {periodoInvalido && <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">A data inicial está depois da data final.</p>}
      </Secao>

      {/* 2. Conferência */}
      <Secao
        numero={2}
        titulo="Conferência Posição OC"
        descricao={`São sorteadas ${OCS_POR_TIPO} OCs de descarga própria e ${OCS_POR_TIPO} de transferência entre depósitos da filial no período (ou todas, quando houver menos). Em cada linha, "Ver no Sispetro" mostra as posições lançadas e a nota de encerramento. Nos critérios Carregado, Chegou ao Destino e Horário de Preenchimento, os valores SIM ou OK são considerados corretos.`}
      >
        {codEmpresa === null && (
          <p role="alert" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            Esta auditoria não tem o código da empresa no Sispetro (filial sem CNPJ ou fora da lista de empresas). Preencha as OCs à mão.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={sortear} disabled={!podeSortear} className={CLASSE_BOTAO_PRIMARIO}>
            {sorteando ? <Loader2 size={15} className="animate-spin" /> : <Dices size={15} />}
            {sorteando ? 'Consultando o Sispetro...' : sorteio ? 'Sortear de novo' : `Buscar no Sispetro e sortear ${OCS_POR_TIPO * TIPOS_OC.length} OCs`}
          </button>
          {codEmpresa !== null && (
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {auditoria?.filial} · empresa {codEmpresa} · {formatarData(periodoInicio)} a {formatarData(periodoFim)}
            </span>
          )}
          {erroSorteio && <span role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">{erroSorteio}</span>}
        </div>

        {sorteio && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm dark:border-slate-700 dark:bg-slate-900/30">
            <p className="text-slate-600 dark:text-slate-300">
              População ({formatarData(sorteio.de)} a {formatarData(sorteio.ate)}):{' '}
              {TIPOS_OC.map(t => `${ROTULO_TIPO_OC[t]} ${sorteio.populacao[t]}`).join(' · ')}
              {' · '}sorteio <b>#{sorteio.semente}</b> em {new Date(sorteio.sorteadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
            </p>
            {sorteio.avisos.length > 0 && (
              <ul className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
                {sorteio.avisos.map(a => <li key={a} className="flex items-start gap-2"><AlertTriangle size={15} className="mt-0.5 shrink-0" />{a}</li>)}
              </ul>
            )}
          </div>
        )}

        <Tabela className="shadow-none">
          <thead>
            <tr>
              <Th className="px-2">OC</Th>
              <Th className="px-2">Carregado</Th>
              <Th className="px-2">Chegou ao Destino</Th>
              <Th className="px-2">Horário Preenchimento</Th>
              <Th className="px-2">Observações</Th>
              <Th className="px-2" />
            </tr>
          </thead>
          <tbody>
            {posicoes.map(posicao => (
              <Fragment key={posicao.id}>
                <tr className={cn(aberta === posicao.id && 'bg-blue-50/50 dark:bg-blue-950/20')}>
                  <Td className="px-2 py-2">
                    {posicao.ocSispetro ? (
                      <div className="min-w-[9rem]">
                        <span className="numeros-tabulares font-bold text-slate-900 dark:text-slate-50">{posicao.oc}</span>
                        <span className="mt-0.5 block">
                          <SeloStatus tom={posicao.ocSispetro.tipo === 'T' ? 'info' : 'neutro'}>
                            {ROTULO_TIPO_OC[posicao.ocSispetro.tipo as TipoOc] ?? posicao.ocSispetro.tipo}
                          </SeloStatus>
                        </span>
                        <span className="numeros-tabulares text-xs text-slate-400">{formatarDataHora(posicao.ocSispetro.dataInclusao)}</span>
                      </div>
                    ) : (
                      <input
                        aria-label="OC"
                        placeholder="OC"
                        value={posicao.oc}
                        onChange={e => atualizarPosicao(posicao.id, 'oc', e.target.value)}
                        className={cn(CLASSE_CONTROLE, 'min-w-[6rem]')}
                      />
                    )}
                  </Td>
                  <Td className="px-2 py-2">
                    <input
                      aria-label="Carregado"
                      placeholder="SIM / OK"
                      value={posicao.carregado}
                      onChange={e => atualizarPosicao(posicao.id, 'carregado', e.target.value)}
                      className={cn(CLASSE_CONTROLE, 'min-w-[7rem]')}
                    />
                  </Td>
                  <Td className="px-2 py-2">
                    <input
                      aria-label="Chegou ao Destino"
                      placeholder="SIM / OK"
                      value={posicao.chegouDestino}
                      onChange={e => atualizarPosicao(posicao.id, 'chegouDestino', e.target.value)}
                      className={cn(CLASSE_CONTROLE, 'min-w-[7rem]')}
                    />
                  </Td>
                  <Td className="px-2 py-2">
                    <input
                      aria-label="Horário Preenchimento"
                      placeholder="SIM / OK"
                      value={posicao.horarioPreenchimento}
                      onChange={e => atualizarPosicao(posicao.id, 'horarioPreenchimento', e.target.value)}
                      className={cn(CLASSE_CONTROLE, 'min-w-[7rem]')}
                    />
                  </Td>
                  <Td className="px-2 py-2">
                    <input
                      aria-label="Observações"
                      placeholder="Observações"
                      value={posicao.observacoes}
                      onChange={e => atualizarPosicao(posicao.id, 'observacoes', e.target.value)}
                      className={cn(CLASSE_CONTROLE, 'min-w-[12rem]')}
                    />
                  </Td>
                  <Td className="whitespace-nowrap px-2 py-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => alternarPainel(posicao)}
                        disabled={codEmpresa === null || !posicao.oc.trim()}
                        aria-expanded={aberta === posicao.id}
                        title={codEmpresa === null ? 'Sem o código da empresa no Sispetro' : !posicao.oc.trim() ? 'Informe o número da OC' : 'Ver posições e nota no Sispetro'}
                        className={CLASSE_BOTAO_FILTRO}
                      >
                        {carregandoOc === posicao.id ? <Loader2 size={14} className="animate-spin" /> : aberta === posicao.id ? <ChevronUp size={14} /> : <Search size={14} />}
                        {aberta === posicao.id ? 'Fechar' : 'Ver no Sispetro'}
                        {aberta !== posicao.id && posicao.detalhe && <ChevronDown size={12} className="text-slate-400" />}
                      </button>
                      {!amostraSorteada && posicoes.length > 1 && <BotaoRemover rotulo="Remover linha" onClick={() => removerPosicao(posicao.id)} />}
                    </div>
                  </Td>
                </tr>
                {aberta === posicao.id && (
                  <tr>
                    <td colSpan={6} className="border-b border-slate-200 bg-slate-50/80 px-4 py-4 dark:border-slate-700 dark:bg-slate-900/40">
                      <PainelOc
                        detalhe={posicao.detalhe}
                        carregando={carregandoOc === posicao.id}
                        erro={erroOc?.id === posicao.id ? erroOc.mensagem : null}
                        aoAtualizar={() => consultarOc(posicao)}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </Tabela>

        <Divisor />

        <Subtitulo>Resumo da Conferência</Subtitulo>
        <Tabela className="shadow-none">
          <thead>
            <tr>
              <Th>Critério</Th>
              <Th className="text-right">Corretos</Th>
              <Th className="text-right">Total</Th>
              <Th className="text-right">Percentual</Th>
            </tr>
          </thead>
          <tbody>
            {resumo.map(linha => (
              <tr key={linha.criterio}>
                <Td className="font-semibold">{linha.criterio}</Td>
                <Td className="numeros-tabulares text-right">{linha.corretos}</Td>
                <Td className="numeros-tabulares text-right">{totalOCs}</Td>
                <Td className="numeros-tabulares text-right font-bold">{calcularPercentual(linha.corretos, totalOCs)}</Td>
              </tr>
            ))}
          </tbody>
        </Tabela>

        {!amostraSorteada && <BotaoAdicionar onClick={adicionarPosicao}>Adicionar linha</BotaoAdicionar>}
      </Secao>

      {/* 3. Resultado */}
      <Secao numero={3} titulo="Resultado">
        <Selecao
          rotulo="Resultado da conferência"
          valor={resultado}
          aoMudar={setResultado}
          opcoes={OPCOES_RESULTADO_PT07}
          placeholder=""
        />
      </Secao>

      {/* 4. Observações */}
      <Secao numero={4} titulo="Observações">
        <AreaTexto
          rotulo="Observações"
          linhas={4}
          valor={observacoes}
          aoMudar={setObservacoes}
          placeholder="Informe observações da conferência..."
        />
      </Secao>

      {/* 5. Providência aplicada */}
      <Secao numero={5} titulo="Providência Aplicada">
        <AreaTexto
          rotulo="Providência aplicada"
          linhas={4}
          valor={providenciaAplicada}
          aoMudar={setProvidenciaAplicada}
          placeholder="Descreva a providência aplicada..."
        />
      </Secao>

      <RodapePapel numero={7} aoSalvarRascunho={() => salvar('rascunho')} aoFinalizar={() => salvar('finalizado')} />
      {aviso.elemento}
    </>
  );
}
