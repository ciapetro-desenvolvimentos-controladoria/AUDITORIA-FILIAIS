<#
  PT07 - Conferência Posição OC (SÓ PARA O AMBIENTE DE TESTES).

  Só LÊ o Sispetro, com o mesmo ODBC (usuário somente leitura) dos coletores
  (C:\ColetorRoboFiscal\coletor.config.json, ou a variável SISPETRO_CONFIG). Quem chama é o
  `npm run dev` deste projeto (vite.config.ts). Na integração, vira um coletor com fila.

  Dois modos:
  1. População (-De/-Ate): OCs não canceladas da empresa, incluídas no período, dos tipos
     T (descarga própria: coleta com caminhão próprio) e N (transferência entre depósitos).
  2. Detalhe (-NumeroOC): a OC, as posições lançadas (OrdemCarregtoPosicao: data/hora informadas,
     usuário e quando foi digitada) e as notas ligadas a ela (NotaFiscalOC + NotaFiscal: a inclusão
     da nota é o encerramento da OC).
  Posições: 4 = CARREGADO, 5 = CHEGOU NO DESTINO (cadastro dba.PosicaoOC).

  Uso: powershell -NoProfile -File sispetro-ocs-pt07.ps1 -CodEmpresa 8 -De 2026-06-01 -Ate 2026-10-31
       powershell -NoProfile -File sispetro-ocs-pt07.ps1 -CodEmpresa 8 -NumeroOC 148212
  Saída: JSON (UTF-8) no stdout.
#>
param(
  [Parameter(Mandatory)][ValidateRange(1, 9999)][int]$CodEmpresa,
  [ValidatePattern('^(\d{4}-\d{2}-\d{2})?$')][string]$De = '',
  [ValidatePattern('^(\d{4}-\d{2}-\d{2})?$')][string]$Ate = '',
  [ValidateRange(0, 2147483647)][int]$NumeroOC = 0,
  [string]$Config = $(if ($env:SISPETRO_CONFIG) { $env:SISPETRO_CONFIG } else { 'C:\ColetorRoboFiscal\coletor.config.json' })
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Inv = [System.Globalization.CultureInfo]::InvariantCulture

if (-not (Test-Path $Config)) { throw "Configuração do Sispetro não encontrada: $Config" }
if ($NumeroOC -eq 0 -and (-not $De -or -not $Ate)) { throw 'Informe o período (-De e -Ate) ou a OC (-NumeroOC).' }
$cfg = Get-Content $Config -Raw -Encoding UTF8 | ConvertFrom-Json

function Texto($v) {
  if ($v -is [System.DBNull] -or $null -eq $v) { return '' }
  if ($v -is [datetime]) { return $v.ToString('yyyy-MM-ddTHH:mm:ss', $Inv) }
  if ($v -is [timespan]) { return $v.ToString('hh\:mm\:ss', $Inv) }
  if ($v -is [decimal] -or $v -is [double] -or $v -is [single]) { return ([decimal]$v).ToString($Inv) }
  return ([string]::Format($Inv, '{0}', $v)).Trim()
}

function Consultar($con, [string]$sql, [object[]]$parametros) {
  $cmd = $con.CreateCommand()
  $cmd.CommandText = $sql
  $cmd.CommandTimeout = 120
  foreach ($p in $parametros) { [void]$cmd.Parameters.AddWithValue('?', $p) }
  $leitor = $cmd.ExecuteReader()
  $linhas = New-Object System.Collections.Generic.List[object]
  try {
    while ($leitor.Read()) {
      $l = [ordered]@{}
      for ($i = 0; $i -lt $leitor.FieldCount; $i++) { $l[$leitor.GetName($i)] = Texto $leitor.GetValue($i) }
      $linhas.Add([pscustomobject]$l)
    }
  } finally { $leitor.Close() }
  return ,$linhas
}

$CABECALHO_OC = "oc.NumeroOC AS numeroOc, TRIM(oc.Tipo) AS tipo, oc.DataInclusao AS dataInclusao, oc.DataConfirmacao AS dataConfirmacao,
  oc.PLACAVEI AS placa, oc.DepositoOrigem AS depositoOrigem, dori.Descricao AS depositoOrigemNome,
  oc.DepositoDestino AS depositoDestino, ddes.Descricao AS depositoDestinoNome, oc.RzSocial AS entidade, oc.Usuario AS usuario"
$JOIN_DEPOSITOS = "LEFT JOIN dba.Deposito dori ON dori.CodDep = oc.DepositoOrigem LEFT JOIN dba.Deposito ddes ON ddes.CodDep = oc.DepositoDestino"

$con = New-Object System.Data.Odbc.OdbcConnection $cfg.odbc
$con.Open()
try {
  if ($NumeroOC -gt 0) {
    $oc = Consultar $con "SELECT $CABECALHO_OC FROM dba.OrdemCarregto oc $JOIN_DEPOSITOS WHERE oc.CodEmpresa = ? AND oc.NumeroOC = ?" @($CodEmpresa, $NumeroOC)
    if ($oc.Count -eq 0) { throw "OC $NumeroOC não encontrada na empresa $CodEmpresa." }
    $posicoes = Consultar $con "SELECT p.SequencialPosicaoOC AS codigo, po.Descricao AS descricao, p.Data AS data, p.Hora AS hora,
        p.Usuario AS usuario, p.DataHoraInclusao AS digitadaEm
      FROM dba.OrdemCarregtoPosicao p LEFT JOIN dba.PosicaoOC po ON po.SequencialPosicaoOC = p.SequencialPosicaoOC
      WHERE p.CodEmpresa = ? AND p.NumeroOC = ? ORDER BY p.DataHoraInclusao, p.Sequencial" @($CodEmpresa, $NumeroOC)
    $notas = Consultar $con "SELECT DISTINCT n.CodEmpresa AS codEmpresa, n.NumeroNF AS numeroNf, n.Serie AS serie, n.ES AS es, n.DataNF AS dataNf,
        n.DataInclusao AS incluidaEm, n.Usuario AS usuario, x.Data AS ligadaEm, x.Usuario AS ligadaPor, n.RzSocialEnt AS entidade
      FROM dba.NotaFiscalOC x JOIN dba.NotaFiscal n ON n.CodEmpresa = x.CodEmpresaNF AND n.Sequencial = x.SequencialNF
      WHERE x.CodEmpresaOC = ? AND x.NumeroOC = ? AND n.cancelada = 0 ORDER BY incluidaEm" @($CodEmpresa, $NumeroOC)
    $saida = [ordered]@{ oc = $oc[0]; posicoes = $posicoes.ToArray(); notas = $notas.ToArray(); consultadoEm = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss', $Inv) }
  } else {
    $dataDe = [datetime]::ParseExact($De, 'yyyy-MM-dd', $Inv)
    $dataAte = [datetime]::ParseExact($Ate, 'yyyy-MM-dd', $Inv)
    if ($dataAte -lt $dataDe) { throw 'A data final é anterior à data inicial.' }
    $ocs = Consultar $con "SELECT $CABECALHO_OC FROM dba.OrdemCarregto oc $JOIN_DEPOSITOS
      WHERE oc.CodEmpresa = ? AND oc.DataInclusao >= ? AND oc.DataInclusao < ?
        AND COALESCE(oc.Cancelado, 0) = 0 AND oc.Tipo IN ('T', 'N')
      ORDER BY oc.NumeroOC" @($CodEmpresa, $dataDe, $dataAte.AddDays(1))
    $saida = [ordered]@{ de = $De; ate = $Ate; ocs = $ocs.ToArray(); consultadoEm = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss', $Inv) }
  }
  [Console]::Out.Write((ConvertTo-Json -InputObject $saida -Depth 4 -Compress))
} finally {
  $con.Close()
}
