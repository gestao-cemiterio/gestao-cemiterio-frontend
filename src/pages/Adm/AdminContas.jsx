import { useEffect, useState } from 'react';
import { KeyRound, Plus, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import {
    createAdmin,
    deleteAdmin,
    fetchAdmins,
    updateAdmin,
} from '../../lib/api';
import AdminSidebar from './AdminSidebar';
import styles from './AdminContas.module.css';

const getToken = () => localStorage.getItem('memorialAdminToken') || '';

const ROTULO_PERFIL = {
    ADMIN: 'Administrador',
    ATENDENTE: 'Atendente',
};

function Modal({ titulo, onClose, children }) {
    return (
        <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={titulo}>
            <div className={styles.modal}>
                <header className={styles.modalHeader}>
                    <h2>{titulo}</h2>
                    <button type="button" className={styles.iconButton} onClick={onClose} aria-label="Fechar">
                        <X size={20} />
                    </button>
                </header>
                <div className={styles.modalBody}>{children}</div>
            </div>
        </div>
    );
}

export default function AdminContas({ onLogout }) {
    const [contas, setContas] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [modal, setModal] = useState(null);
    const [formulario, setFormulario] = useState({
        nome: '',
        email: '',
        password: '',
        role: 'ADMIN',
    });
    const [novaSenha, setNovaSenha] = useState('');
    const [salvando, setSalvando] = useState(false);

    useEffect(() => {
        let cancelado = false;

        async function carregar() {
            try {
                const dados = await fetchAdmins(getToken());
                if (!cancelado) setContas(Array.isArray(dados) ? dados : []);
            } catch (e) {
                if (!cancelado) setErro(e.message || 'Não foi possível carregar as contas.');
            } finally {
                if (!cancelado) setCarregando(false);
            }
        }

        carregar();
        return () => { cancelado = true; };
    }, []);

    function abrirCriar() {
        setErro('');
        setFormulario({ nome: '', email: '', password: '', role: 'ADMIN' });
        setModal({ tipo: 'criar' });
    }

    function abrirSenha(conta) {
        setErro('');
        setNovaSenha('');
        setModal({ tipo: 'senha', conta });
    }

    function abrirExcluir(conta) {
        setErro('');
        setModal({ tipo: 'excluir', conta });
    }

    function atualizarCampo(campo, valor) {
        setFormulario((atual) => ({ ...atual, [campo]: valor }));
    }

    async function recarregar() {
        const dados = await fetchAdmins(getToken());
        setContas(Array.isArray(dados) ? dados : []);
    }

    async function criar(event) {
        event.preventDefault();
        setErro('');
        setSalvando(true);

        try {
            await createAdmin(formulario, getToken());
            await recarregar();
            setModal(null);
        } catch (e) {
            setErro(e.message || 'Não foi possível criar a conta.');
        } finally {
            setSalvando(false);
        }
    }

    async function trocarSenha(event) {
        event.preventDefault();
        setErro('');
        setSalvando(true);

        try {
            await updateAdmin(modal.conta.id, { password: novaSenha }, getToken());
            await recarregar();
            setModal(null);
        } catch (e) {
            setErro(e.message || 'Não foi possível alterar a senha.');
        } finally {
            setSalvando(false);
        }
    }

    async function excluir() {
        setErro('');
        setSalvando(true);

        try {
            await deleteAdmin(modal.conta.id, getToken());
            await recarregar();
            setModal(null);
        } catch (e) {
            setErro(e.message || 'Não foi possível excluir a conta.');
        } finally {
            setSalvando(false);
        }
    }

    return (
        <div className={styles.layout}>
            <AdminSidebar onLogout={onLogout} />

            <div className={styles.main}>
                <div className={styles.content}>
                    <header className={styles.pageHeader}>
                        <div>
                            <h1>Contas de acesso</h1>
                            <p>Cadastre usuários, defina o perfil e altere senhas do painel administrativo.</p>
                        </div>
                        <button type="button" className={styles.btnPrimary} onClick={abrirCriar}>
                            <Plus size={18} /> Nova conta
                        </button>
                    </header>

                    <div className={styles.pageBody}>
                        {erro && !modal && <div className={styles.erro}>{erro}</div>}

                        <section className={styles.card}>
                            <div className={styles.cardHeader}>
                                <Users size={20} />
                                <h2>Usuários cadastrados</h2>
                                <span className={styles.badge}>{contas.length}</span>
                            </div>

                            {carregando ? (
                                <p className={styles.vazio}>Carregando contas...</p>
                            ) : contas.length === 0 ? (
                                <p className={styles.vazio}>Nenhuma conta encontrada.</p>
                            ) : (
                                <div className={styles.tableWrap}>
                                    <table className={styles.table}>
                                        <thead>
                                            <tr>
                                                <th>Nome</th>
                                                <th>E-mail</th>
                                                <th>Perfil</th>
                                                <th className={styles.acoes}>Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {contas.map((conta) => (
                                                <tr key={conta.id}>
                                                    <td>{conta.nome}</td>
                                                    <td>{conta.email}</td>
                                                    <td>
                                                        <span className={`${styles.perfil} ${conta.role === 'ADMIN' ? styles.perfilAdmin : ''}`}>
                                                            <ShieldCheck size={14} />
                                                            {ROTULO_PERFIL[conta.role] || conta.role}
                                                        </span>
                                                    </td>
                                                    <td className={styles.acoes}>
                                                        <button type="button" className={styles.btnGhost} onClick={() => abrirSenha(conta)}>
                                                            <KeyRound size={16} /> Trocar senha
                                                        </button>
                                                        <button type="button" className={styles.btnPerigo} onClick={() => abrirExcluir(conta)}>
                                                            <Trash2 size={16} /> Excluir
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            </div>

            {modal?.tipo === 'criar' && (
                <Modal titulo="Nova conta" onClose={() => setModal(null)}>
                    <form className={styles.form} onSubmit={criar}>
                        <label>
                            Nome
                            <input
                                value={formulario.nome}
                                onChange={(e) => atualizarCampo('nome', e.target.value)}
                                placeholder="Nome completo"
                                required
                            />
                        </label>
                        <label>
                            E-mail
                            <input
                                type="email"
                                value={formulario.email}
                                onChange={(e) => atualizarCampo('email', e.target.value)}
                                placeholder="usuario@prefeitura.gov.br"
                                required
                            />
                        </label>
                        <label>
                            Perfil
                            <select
                                value={formulario.role}
                                onChange={(e) => atualizarCampo('role', e.target.value)}
                            >
                                <option value="ADMIN">Administrador</option>
                                <option value="ATENDENTE">Atendente</option>
                            </select>
                        </label>
                        <label>
                            Senha
                            <input
                                type="password"
                                value={formulario.password}
                                onChange={(e) => atualizarCampo('password', e.target.value)}
                                placeholder="Mínimo de 8 caracteres"
                                minLength={8}
                                autoComplete="new-password"
                                required
                            />
                        </label>
                        {erro && <div className={styles.erro}>{erro}</div>}
                        <footer className={styles.modalFooter}>
                            <button type="button" className={styles.btnGhost} onClick={() => setModal(null)}>Cancelar</button>
                            <button type="submit" className={styles.btnPrimary} disabled={salvando}>
                                {salvando ? 'Salvando...' : 'Criar conta'}
                            </button>
                        </footer>
                    </form>
                </Modal>
            )}

            {modal?.tipo === 'senha' && (
                <Modal titulo={`Trocar senha de ${modal.conta.nome}`} onClose={() => setModal(null)}>
                    <form className={styles.form} onSubmit={trocarSenha}>
                        <p className={styles.ajuda}>A nova senha substitui a atual imediatamente.</p>
                        <label>
                            Nova senha
                            <input
                                type="password"
                                value={novaSenha}
                                onChange={(e) => setNovaSenha(e.target.value)}
                                placeholder="Mínimo de 8 caracteres"
                                minLength={8}
                                autoComplete="new-password"
                                required
                            />
                        </label>
                        {erro && <div className={styles.erro}>{erro}</div>}
                        <footer className={styles.modalFooter}>
                            <button type="button" className={styles.btnGhost} onClick={() => setModal(null)}>Cancelar</button>
                            <button type="submit" className={styles.btnPrimary} disabled={salvando}>
                                {salvando ? 'Salvando...' : 'Alterar senha'}
                            </button>
                        </footer>
                    </form>
                </Modal>
            )}

            {modal?.tipo === 'excluir' && (
                <Modal titulo="Excluir conta" onClose={() => setModal(null)}>
                    <div className={styles.form}>
                        <p>
                            Excluir a conta de <strong>{modal.conta.email}</strong>? Esta ação não pode ser desfeita.
                        </p>
                        {erro && <div className={styles.erro}>{erro}</div>}
                        <footer className={styles.modalFooter}>
                            <button type="button" className={styles.btnGhost} onClick={() => setModal(null)}>Cancelar</button>
                            <button type="button" className={styles.btnPerigo} onClick={excluir} disabled={salvando}>
                                {salvando ? 'Excluindo...' : 'Excluir'}
                            </button>
                        </footer>
                    </div>
                </Modal>
            )}
        </div>
    );
}
