import { useEffect, useState } from "react";
import {
    Box,
    IconButton,
    TextField,
    Tooltip,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    Button,
    Dialog,
    DialogActions,
    Divider,
    Typography,
    DialogTitle,
    DialogContent,  
} from "@mui/material";


import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";

import PageTable from "../../components/PageTable";
import FormDialog from "../../components/FormDialog";
import ConfirmDialog from "../../components/ConfirmDialog";
import StatusSwitch from "../../components/StatusSwitch";
import AppSnackbar from "../../components/AppSnackbar";

import {
    buscarCondominios,
    criarCondominio,
    editarCondominio,
    alterarStatusCondominio,
} from "../../services/api";

const formularioInicial = {
    nome: "",
    cnpj: "",
    endereco: "",
    numero: "",
    cidade: "",
    estado: "",
};

export default function Condominios() {
    const [condominios, setCondominios] = useState([]);

    const [loading, setLoading] = useState(true);
    const [salvando, setSalvando] = useState(false);

    const [modalAberto, setModalAberto] = useState(false);
    const [condominioEditando, setCondominioEditando] = useState(null);

    const [formulario, setFormulario] = useState(formularioInicial);

    const [confirmacaoAberta, setConfirmacaoAberta] = useState(false);
    const [condominioStatus, setCondominioStatus] = useState(null);

    const [condominioSelecionado, setCondominioSelecionado] = useState(null);
    const [modalVisualizacao, setModalVisualizacao] = useState(false);


    const [snackbar, setSnackbar] = useState({
        open: false,
        message: "",
        severity: "success",
    });


    async function carregarCondominios() {
        try {
            setLoading(true);

            const dados = await buscarCondominios();

            setCondominios(dados);
        } catch (error) {
            mostrarMensagem(
                error.message || "Não foi possível buscar os condomínios.",
                "error"
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        carregarCondominios();
    }, []);


    function mostrarMensagem(message, severity = "success") {
        setSnackbar({
            open: true,
            message,
            severity,
        });
    }


    function abrirNovoCondominio() {
        setCondominioEditando(null);
        setFormulario(formularioInicial);
        setModalAberto(true);
    }

    function abrirEdicao(condominio) {
        setCondominioEditando(condominio);

        setFormulario({
            nome: condominio.nome ?? "",
            cnpj: condominio.cnpj ?? "",
            endereco: condominio.endereco ?? "",
            numero: condominio.numero ?? "",
            cidade: condominio.cidade ?? "",
            estado: condominio.estado ?? "",
        });

        setModalAberto(true);
    }

    function fecharModal() {
        if (salvando) {
            return;
        }

        setModalAberto(false);
        setCondominioEditando(null);
        setFormulario(formularioInicial);
    }

    function alterarCampo(campo, valor) {
        setFormulario((atual) => ({
            ...atual,
            [campo]: valor,
        }));
    }

    async function salvarCondominio() {
        if (!formulario.nome.trim()) {
            mostrarMensagem("Informe o nome do condomínio.", "error");
            return;
        }

        if (!formulario.cnpj.trim()) {
            mostrarMensagem("Informe o CNPJ.", "error");
            return;
        }

        if (!formulario.endereco.trim()) {
            mostrarMensagem("Informe o endereço.", "error");
            return;
        }

        if (!formulario.numero.trim()) {
            mostrarMensagem("Informe o número.", "error");
            return;
        }

        if (!formulario.cidade.trim()) {
            mostrarMensagem("Informe a cidade.", "error");
            return;
        }

        if (!formulario.estado.trim()) {
            mostrarMensagem("Informe o estado.", "error");
            return;
        }

        try {
            setSalvando(true);

            if (condominioEditando) {
                await editarCondominio(
                    condominioEditando.id,
                    formulario
                );

                mostrarMensagem(
                    "Condomínio atualizado com sucesso."
                );
            } else {
                await criarCondominio(formulario);

                mostrarMensagem(
                    "Condomínio criado com sucesso."
                );
            }

            fecharModal();

            await carregarCondominios();
        } catch (error) {
            mostrarMensagem(
                error.message || "Não foi possível salvar o condomínio.",
                "error"
            );
        } finally {
            setSalvando(false);
        }
    }

    function solicitarAlteracaoStatus(condominio) {
        setCondominioStatus(condominio);
        setConfirmacaoAberta(true);
    }

    function fecharConfirmacao() {
        if (salvando) {
            return;
        }

        setConfirmacaoAberta(false);
        setCondominioStatus(null);
    }

    async function confirmarAlteracaoStatus() {
        if (!condominioStatus) {
            return;
        }

        try {
            setSalvando(true);

            await alterarStatusCondominio(condominioStatus.id);

            setCondominios((condominiosAtuais) =>
                condominiosAtuais.map((item) =>
                    item.id === condominioStatus.id
                        ? {
                            ...item,
                            ativo: !item.ativo,
                        }
                        : item
                )
            );

            mostrarMensagem(
                `Condomínio ${condominioStatus.ativo ? "desativado" : "ativado"
                } com sucesso.`,
                "success"
            );

            setConfirmacaoAberta(false);
            setCondominioStatus(null);
        } catch (error) {
            mostrarMensagem(
                error.message || "Não foi possível alterar o status.",
                "error"
            );
        } finally {
            setSalvando(false);
        }
    }

    function visualizarCondominio(condominio) {
        setCondominioSelecionado(condominio);
        setModalVisualizacao(true);
    }

    function fecharModalVisualizacao() {
        setCondominioSelecionado(null);
        setModalVisualizacao(false);
    }

    const columns = [
        {
            field: "nome",
            label: "Condomínio",
        },
        {
            field: "cnpj",
            label: "CNPJ",
        },
        {
            field: "endereco",
            label: "Endereço",
            render: (row) =>
                `${row.endereco}, ${row.numero}`,
        },
        {
            field: "cidade",
            label: "Cidade",
        },
        {
            field: "estado",
            label: "UF",
        },
        {
            field: "ativo",
            label: "Status",
            render: (row) => (
                <StatusSwitch
                    checked={Boolean(row.ativo)}
                    onChange={() => solicitarAlteracaoStatus(row)}
                    labelAtivo="Ativo"
                    labelInativo="Inativo"
                />
            ),
        },
        {
            field: "acoes",
            label: "Ações",
            render: (row) => (
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 0.5,
                    }}
                >
                    <Tooltip title="Visualizar">
                        <IconButton
                            size="small"
                            onClick={() => visualizarCondominio(row)}
                            sx={{
                                color: "#527565",
                                "&:hover": {
                                    backgroundColor: "#eef6f1",
                                    color: "#198754",
                                },
                            }}
                        >
                            <VisibilityRoundedIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>

                    <Tooltip title="Editar">
                        <IconButton
                            size="small"
                            onClick={() => abrirEdicao(row)}
                            sx={{
                                color: "#198754",
                                "&:hover": {
                                    backgroundColor: "#eef6f1",
                                },
                            }}
                        >
                            <EditRoundedIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Box>
            ),
        },
    ];

    return (
        <>
            <PageTable
                titulo="Condomínios"
                descricao="Gerencie os condomínios cadastrados no sistema."
                textoBotao="Novo condomínio"
                onClick={abrirNovoCondominio}
                columns={columns}
                rows={condominios}
                loading={loading}
                emptyMessage="Nenhum condomínio encontrado."
                search={{
                    enabled: true,
                    placeholder: "Buscar condomínio...",
                    fields: [
                        "nome",
                        "cnpj",
                        "endereco",
                        "cidade",
                        "estado",
                    ],
                }}
                filters={[
                    {
                        field: "ativo",
                        label: "Status",
                        options: [
                            {
                                value: "todos",
                                label: "Todos",
                            },
                            {
                                value: true,
                                label: "Ativos",
                            },
                            {
                                value: false,
                                label: "Inativos",
                            },
                        ],
                    },
                ]}
                sortOptions={[
                    {
                        field: "nome",
                        label: "Nome",
                    },
                    {
                        field: "cidade",
                        label: "Cidade",
                    },
                ]}
            />

            <FormDialog
                open={modalAberto}
                title={
                    condominioEditando
                        ? "Editar condomínio"
                        : "Novo condomínio"
                }
                onClose={fecharModal}
                onSubmit={salvarCondominio}
                loading={salvando}
                submitText={
                    condominioEditando
                        ? "Salvar alterações"
                        : "Cadastrar"
                }
            >
                <Box
                    sx={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 2,
                        pt: 1,
                    }}
                >
                    <TextField
                        label="Nome"
                        value={formulario.nome}
                        onChange={(event) =>
                            alterarCampo("nome", event.target.value)
                        }
                        fullWidth
                        required
                        sx={{
                            gridColumn: "1 / -1",
                        }}
                    />

                    <TextField
                        label="CNPJ"
                        value={formulario.cnpj}
                        onChange={(event) =>
                            alterarCampo("cnpj", event.target.value)
                        }
                        fullWidth
                        required
                    />

                    <TextField
                        label="Endereço"
                        value={formulario.endereco}
                        onChange={(event) =>
                            alterarCampo(
                                "endereco",
                                event.target.value
                            )
                        }
                        fullWidth
                        required
                    />

                    <TextField
                        label="Número"
                        value={formulario.numero}
                        onChange={(event) =>
                            alterarCampo(
                                "numero",
                                event.target.value
                            )
                        }
                        fullWidth
                        required
                    />

                    <TextField
                        label="Cidade"
                        value={formulario.cidade}
                        onChange={(event) =>
                            alterarCampo(
                                "cidade",
                                event.target.value
                            )
                        }
                        fullWidth
                        required
                    />

                    <FormControl fullWidth>
                        <InputLabel id="estado-label">Estado</InputLabel>

                        <Select
                            labelId="estado-label"
                            value={formulario.estado}
                            label="Estado"
                            onChange={(event) =>
                                setFormulario({
                                    ...formulario,
                                    estado: event.target.value,
                                })
                            }
                        >
                            <MenuItem value="AC">Acre - AC</MenuItem>
                            <MenuItem value="AL">Alagoas - AL</MenuItem>
                            <MenuItem value="AP">Amapá - AP</MenuItem>
                            <MenuItem value="AM">Amazonas - AM</MenuItem>
                            <MenuItem value="BA">Bahia - BA</MenuItem>
                            <MenuItem value="CE">Ceará - CE</MenuItem>
                            <MenuItem value="DF">Distrito Federal - DF</MenuItem>
                            <MenuItem value="ES">Espírito Santo - ES</MenuItem>
                            <MenuItem value="GO">Goiás - GO</MenuItem>
                            <MenuItem value="MA">Maranhão - MA</MenuItem>
                            <MenuItem value="MT">Mato Grosso - MT</MenuItem>
                            <MenuItem value="MS">Mato Grosso do Sul - MS</MenuItem>
                            <MenuItem value="MG">Minas Gerais - MG</MenuItem>
                            <MenuItem value="PA">Pará - PA</MenuItem>
                            <MenuItem value="PB">Paraíba - PB</MenuItem>
                            <MenuItem value="PR">Paraná - PR</MenuItem>
                            <MenuItem value="PE">Pernambuco - PE</MenuItem>
                            <MenuItem value="PI">Piauí - PI</MenuItem>
                            <MenuItem value="RJ">Rio de Janeiro - RJ</MenuItem>
                            <MenuItem value="RN">Rio Grande do Norte - RN</MenuItem>
                            <MenuItem value="RS">Rio Grande do Sul - RS</MenuItem>
                            <MenuItem value="RO">Rondônia - RO</MenuItem>
                            <MenuItem value="RR">Roraima - RR</MenuItem>
                            <MenuItem value="SC">Santa Catarina - SC</MenuItem>
                            <MenuItem value="SP">São Paulo - SP</MenuItem>
                            <MenuItem value="SE">Sergipe - SE</MenuItem>
                            <MenuItem value="TO">Tocantins - TO</MenuItem>
                        </Select>
                    </FormControl>
                </Box>
            </FormDialog>




            <ConfirmDialog
                open={confirmacaoAberta}
                title={
                    condominioStatus?.ativo
                        ? "Desativar condomínio"
                        : "Ativar condomínio"
                }
                message={
                    condominioStatus?.ativo
                        ? `Deseja realmente desativar o condomínio "${condominioStatus?.nome}"?`
                        : `Deseja realmente ativar o condomínio "${condominioStatus?.nome}"?`
                }
                onClose={fecharConfirmacao}
                onConfirm={confirmarAlteracaoStatus}
                loading={salvando}
            />

            <Dialog
                open={modalVisualizacao}
                onClose={fecharModalVisualizacao}
                fullWidth
                maxWidth="sm"
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                    },
                }}
            >
                <DialogTitle
                    sx={{
                        fontWeight: 700,
                        color: "#183b2a",
                    }}
                >
                    Detalhes do condomínio
                </DialogTitle>

                <Divider />

                <DialogContent sx={{ py: 3 }}>
                    {condominioSelecionado && (
                        <Box
                            sx={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 2,
                            }}
                        >
                            <Typography>
                                <strong>Nome:</strong>{" "}
                                {condominioSelecionado.nome}
                            </Typography>

                            <Typography>
                                <strong>CNPJ:</strong>{" "}
                                {condominioSelecionado.cnpj}
                            </Typography>

                            <Typography>
                                <strong>Endereço:</strong>{" "}
                                {condominioSelecionado.endereco},{" "}
                                {condominioSelecionado.numero}
                            </Typography>

                            <Typography>
                                <strong>Cidade:</strong>{" "}
                                {condominioSelecionado.cidade}
                            </Typography>

                            <Typography>
                                <strong>Estado:</strong>{" "}
                                {condominioSelecionado.estado}
                            </Typography>

                            <Typography>
                                <strong>Status:</strong>{" "}
                                {condominioSelecionado.ativo
                                    ? "Ativo"
                                    : "Inativo"}
                            </Typography>
                        </Box>
                    )}
                </DialogContent>

                <DialogActions
                    sx={{
                        px: 3,
                        py: 2,
                        borderTop: "1px solid #e2e8e4",
                    }}
                >
                    <Button
                        onClick={fecharModalVisualizacao}
                        variant="outlined"
                        sx={{
                            textTransform: "none",
                            borderRadius: 2,
                        }}
                    >
                        Fechar
                    </Button>
                </DialogActions>
            </Dialog>

            <AppSnackbar
                open={snackbar.open}
                message={snackbar.message}
                severity={snackbar.severity}
                onClose={() =>
                    setSnackbar((atual) => ({
                        ...atual,
                        open: false,
                    }))
                }
            />
        </>
    );
}