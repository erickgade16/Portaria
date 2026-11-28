import { TextField } from "@mui/material";

import { TIPO_UNIDADE } from "../utils/unidades";

// Detalhes opcionais da unidade, conforme o tipo:
// Apartamento/Sala -> Andar | Casa -> Lote | Sala -> Empresa/ocupante |
// Loja -> Nome da loja.
export default function CamposUnidade({
  tipo,
  form,
  alterarCampo,
  disabled = false,
}) {
  const t = Number(tipo);

  return (
    <>
      {(t === TIPO_UNIDADE.APARTAMENTO || t === TIPO_UNIDADE.SALA) && (
        <TextField
          label="Andar"
          placeholder="Opcional. Ex.: 3"
          fullWidth
          disabled={disabled}
          value={form.andar ?? ""}
          onChange={(e) => alterarCampo("andar", e.target.value)}
          inputProps={{ maxLength: 20 }}
        />
      )}

      {t === TIPO_UNIDADE.CASA && (
        <TextField
          label="Lote"
          placeholder="Opcional. Ex.: 7"
          fullWidth
          disabled={disabled}
          value={form.lote ?? ""}
          onChange={(e) => alterarCampo("lote", e.target.value)}
          inputProps={{ maxLength: 20 }}
        />
      )}

      {t === TIPO_UNIDADE.SALA && (
        <TextField
          label="Empresa / ocupante"
          placeholder="Opcional"
          fullWidth
          disabled={disabled}
          value={form.ocupante ?? ""}
          onChange={(e) => alterarCampo("ocupante", e.target.value)}
          inputProps={{ maxLength: 150 }}
        />
      )}

      {t === TIPO_UNIDADE.LOJA && (
        <TextField
          label="Nome da loja"
          placeholder="Opcional"
          fullWidth
          disabled={disabled}
          value={form.nomeLoja ?? ""}
          onChange={(e) => alterarCampo("nomeLoja", e.target.value)}
          inputProps={{ maxLength: 150 }}
        />
      )}
    </>
  );
}
