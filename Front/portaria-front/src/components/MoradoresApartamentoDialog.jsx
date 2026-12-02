import { useCallback, useEffect, useState } from "react";

import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  TextField,
  Typography,
} from "@mui/material";

import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";

import StatusSwitch from "./StatusSwitch";
import StatusChip from "./StatusChip";

import {
  alterarStatusUsuario,
  buscarUsuarios,
  criarUsuario,
} from "../services/api";
import {
  formatarApartamento,
  formatarTelefone,
  somenteDigitos,
  telefoneValido,
} from "../utils/perfis";

const PERFIL_MORADOR = 4;

export default function MoradoresApartamentoDialog({
  open,
  apartamento,
  podeEditar,
  onClose,
  onAlterado,
}) {
  const [moradores, setMoradores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nome, setNome] = useState("");
  const [whatsApp, setWhatsApp] = useState("");
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    if (!apartamento) return;

    try {
      setLoading(true);
      const data = await buscarUsuarios({
        perfil: PERFIL_MORADOR,
        apartamentoId: apartamento.id,
      });
      setMoradores(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      setErro(error?.message || "Erro ao carregar moradores.");
    } finally {
      setLoading(false);
    }
  }, [apartamento]);

  useEffect(() => {
    if (open) {
      setNome("");
      setWhatsApp("");
      setErro("");
      carregar();
    }
  }, [open, carregar]);

  async function adicionar() {
    setErro("");

    if (!nome.trim()) {
      setErro("Informe o nome do morador.");
      return;
    }

    if (!somenteDigitos(whatsApp)) {
      setErro("Informe o WhatsApp do morador.");
      return;
    }

    if (!telefoneValido(whatsApp)) {
      setErro("WhatsApp inválido. Use DDD + número, ex.: (11) 98873-3392.");
      return;
    }

    try {
      setSaving(true);

      await criarUsuario({
        nome,
        whatsApp: somenteDigitos(whatsApp),
        perfil: PERFIL_MORADOR,
        condominioId: apartamento.condominioId,
        apartamentoId: apartamento.id,
      });

      setNome("");
      setWhatsApp("");
      await carregar();
      onAlterado?.();
    } catch (error) {
      console.error(error);
      setErro(error?.message || "Não foi possível cadastrar o morador.");
    } finally {
      setSaving(false);
    }
  }

  async function alternarStatus(morador) {
    try {
      await alterarStatusUsuario(morador.id);
      await carregar();
      onAlterado?.();
    } catch (error) {
      console.error(error);
      setErro(error?.message || "Não foi possível alterar o status.");
    }
  }

  if (!apartamento) return null;

  const apartamentoAtivo = Boolean(apartamento.ativo);

  return (
    <Dialog
      open={open}
      onClose={() => !saving && onClose()}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>
        Moradores — {formatarApartamento(apartamento.bloco, apartamento.numero)}
      </DialogTitle>

      <DialogContent>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
            <CircularProgress size={28} />
          </Box>
        ) : moradores.length === 0 ? (
          <Typography sx={{ color: "var(--c-muted)", py: 2 }}>
            Nenhum morador cadastrado neste apartamento.
          </Typography>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column" }}>
            {moradores.map((m, indice) => (
              <Box key={m.id}>
                {indice > 0 && <Divider />}
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 2,
                    py: 1.5,
                  }}
                >
                  <Box>
                    <Typography sx={{ fontWeight: 600 }}>{m.nome}</Typography>
                    <Typography sx={{ color: "var(--c-muted)", fontSize: 14 }}>
                      {formatarTelefone(m.whatsApp) || "Sem WhatsApp"}
                    </Typography>
                  </Box>

                  {podeEditar ? (
                    <StatusSwitch
                      checked={Boolean(m.ativo)}
                      onChange={() => alternarStatus(m)}
                      labelAtivo="Ativo"
                      labelInativo="Inativo"
                    />
                  ) : (
                    <StatusChip
                      ativo={m.ativo}
                      labelAtivo="Ativo"
                      labelInativo="Inativo"
                    />
                  )}
                </Box>
              </Box>
            ))}
          </Box>
        )}

        {podeEditar && apartamentoAtivo && (
          <>
            <Divider sx={{ my: 2 }} />

            <Typography sx={{ fontWeight: 600, mb: 1.5 }}>
              Adicionar morador
            </Typography>

            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <TextField
                label="Nome"
                fullWidth
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />

              <TextField
                label="WhatsApp"
                fullWidth
                placeholder="(11) 98873-3392"
                value={whatsApp}
                onChange={(e) => setWhatsApp(formatarTelefone(e.target.value))}
              />

              <Button
                variant="outlined"
                startIcon={<PersonAddAlt1Icon />}
                onClick={adicionar}
                disabled={saving}
              >
                {saving ? "Adicionando..." : "Adicionar morador"}
              </Button>
            </Box>
          </>
        )}

        {podeEditar && !apartamentoAtivo && (
          <Typography sx={{ color: "var(--c-muted)", fontSize: 14, mt: 2 }}>
            Ative o apartamento para cadastrar novos moradores.
          </Typography>
        )}

        {erro && (
          <Typography sx={{ color: "#DC2626", fontSize: 14, mt: 2 }}>
            {erro}
          </Typography>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Fechar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
