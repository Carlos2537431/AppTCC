import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Image } from 'react-native';
import { db } from './firebase.js';
import { ref, push } from 'firebase/database';

// Componente principal da aplicação (React Native)
export default function App() {
  // Estados do formulário e controle de UI
  const [nome, setNome] = useState(''); // nome da pessoa que denuncia
  const [cpf, setCpf] = useState(''); // CPF (string formatada)
  const [telefone, setTelefone] = useState(''); // telefone (com DDD)
  const [placa, setPlaca] = useState(''); // placa do veículo
  const [modelo, setModelo] = useState(''); // modelo do veículo
  const [tipo, setTipo] = useState('furto'); // tipo de incidente: 'furto' ou 'roubo'
  const [descricao, setDescricao] = useState(''); // descrição do incidente
  const [mensagem, setMensagem] = useState({ tipo: '', texto: '' }); // feedback ao usuário (erro/sucesso)
  const [isSubmitting, setIsSubmitting] = useState(false); // flag para evitar múltiplos envios

  // Validação de CPF (algoritmo padrão brasileiro)
  const isValidCPF = (cpf) => {
    cpf = cpf.replace(/[^\d]/g, ''); // remove qualquer caractere não numérico
    if (cpf.length !== 11 || /^([0-9])\1+$/.test(cpf)) return false; // checa repetição ou tamanho incorreto
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += parseInt(cpf.charAt(i)) * (10 - i); // soma para primeiro dígito verificador
    let firstCheck = (sum * 10) % 11;
    if (firstCheck === 10) firstCheck = 0;
    if (firstCheck !== parseInt(cpf.charAt(9))) return false; // compara primeiro dígito verificador
    sum = 0;
    for (let i = 0; i < 10; i++) sum += parseInt(cpf.charAt(i)) * (11 - i); // soma para segundo dígito verificador
    let secondCheck = (sum * 10) % 11;
    if (secondCheck === 10) secondCheck = 0;
    return secondCheck === parseInt(cpf.charAt(10)); // compara segundo dígito verificador
  };

  // Validação de placa (suporta formato Mercosul e antigo)
  const isValidLicensePlate = (plate) => {
    const mercosul = /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/i; // ex: ABC1D23
    const antigo = /^[A-Z]{3}[0-9]{4}$/i; // ex: ABC1234
    return mercosul.test(plate) || antigo.test(plate);
  };

  // Validação de telefone: 10 ou 11 dígitos após remover não dígitos
  const isValidPhone = (phone) => {
    const cleaned = phone.replace(/[^\d]/g, '');
    return cleaned.length === 10 || cleaned.length === 11;
  };

  // Validação geral do formulário para habilitar/desabilitar o botão
  const isFormValid = () => {
    return (
      nome &&
      isValidCPF(cpf) &&
      modelo &&
      isValidLicensePlate(placa) &&
      isValidPhone(telefone) &&
      descricao
    );
  };

  // Reseta campos do formulário para estado inicial
  const resetForm = () => {
    setNome('');
    setCpf('');
    setTelefone('');
    setPlaca('');
    setModelo('');
    setTipo('furto');
    setDescricao('');
  };

  // Envio do formulário para o Realtime Database do Firebase
  const handleSubmit = async () => {
    setMensagem({ tipo: '', texto: '' }); // limpa mensagens anteriores

    // Validações específicas com feedback ao usuário
    if (!isValidCPF(cpf)) {
      setMensagem({ tipo: 'erro', texto: 'Por favor, insira um CPF válido.' });
      return;
    }
    if (!isValidLicensePlate(placa)) {
      setMensagem({ tipo: 'erro', texto: 'Por favor, insira uma placa válida (ex: ABC1234 ou ABC1D23).' });
      return;
    }
    if (!isValidPhone(telefone)) {
      setMensagem({ tipo: 'erro', texto: 'Por favor, insira um telefone válido (apenas números, com DDD).' });
      return;
    }

    setIsSubmitting(true); // evita múltiplos envios enquanto processa
    try {
      // push adiciona um novo registro em 'denuncias' com um id gerado automaticamente
      await push(ref(db, 'denuncias'), {
        nome,
        cpf,
        telefone,
        placa,
        modelo,
        tipo,
        descricao,
        data: new Date().toISOString(), // data/hora em ISO
      });
      setMensagem({ tipo: 'sucesso', texto: 'Boletim de Ocorrência registrado com sucesso!' });
      resetForm(); // limpa o formulário após sucesso
    } catch (error) {
      // captura e informa erro ao usuário
      setMensagem({ tipo: 'erro', texto: 'Erro ao registrar o boletim. Tente novamente.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Renderização da UI
  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {/* Cabeçalho com logo e título */}
      <View style={styles.header}>
        <Image source={require('./assets/pm.png')} style={styles.logo} />
        <Text style={styles.headerTitle}>Denúncia de Veículo Roubado</Text>
      </View>

      {/* Mensagem de feedback (erro ou sucesso) */}
      {mensagem.texto ? (
        <View style={[styles.mensagem, mensagem.tipo === 'erro' ? styles.erro : styles.sucesso]}>
          <Text style={styles.mensagemIcon}>{mensagem.tipo === 'erro' ? '❌' : '✅'}</Text>
          <Text style={styles.mensagemTexto}>{mensagem.texto}</Text>
        </View>
      ) : null}

      {/* Cartão do formulário */}
      <View style={styles.formCard}>
        <TextInput
          style={styles.input}
          placeholder="Nome"
          value={nome}
          onChangeText={setNome}
          placeholderTextColor="#888"
        />
        <TextInput
          style={styles.input}
          placeholder="CPF"
          value={cpf}
          onChangeText={setCpf}
          keyboardType="numeric"
          maxLength={14}
          placeholderTextColor="#888"
        />
        <TextInput
          style={styles.input}
          placeholder="Telefone"
          value={telefone}
          onChangeText={setTelefone}
          keyboardType="phone-pad"
          placeholderTextColor="#888"
        />
        <TextInput
          style={styles.input}
          placeholder="Placa do carro"
          value={placa}
          onChangeText={setPlaca}
          autoCapitalize="characters"
          maxLength={7}
          placeholderTextColor="#888"
        />
        <TextInput
          style={styles.input}
          placeholder="Modelo do carro"
          value={modelo}
          onChangeText={setModelo}
          placeholderTextColor="#888"
        />

        {/* Picker customizado para tipo de incidente */}
        <View style={styles.pickerContainer}>
          <Text style={styles.label}>Tipo de incidente:</Text>
          <View style={styles.pickerRow}>
            <TouchableOpacity
              style={[styles.pickerButton, tipo === 'furto' && styles.pickerButtonActive]}
              onPress={() => setTipo('furto')}
            >
              <Text style={[styles.pickerButtonText, tipo === 'furto' && styles.pickerButtonTextActive]}>Furto</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.pickerButton, tipo === 'roubo' && styles.pickerButtonActive]}
              onPress={() => setTipo('roubo')}
            >
              <Text style={[styles.pickerButtonText, tipo === 'roubo' && styles.pickerButtonTextActive]}>Roubo</Text>
            </TouchableOpacity>
          </View>
        </View>

        <TextInput
          style={[styles.input, { height: 80 }]}
          placeholder="Descrição"
          value={descricao}
          onChangeText={setDescricao}
          multiline
          placeholderTextColor="#888"
        />

        {/* Botão de envio: desabilitado se formulário inválido ou enviando */}
        <TouchableOpacity
          style={[styles.button, (!isFormValid() || isSubmitting) && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting || !isFormValid()}
        >
          <Text style={styles.buttonText}>{isSubmitting ? 'Enviando...' : 'Registrar Ocorrência'}</Text>
        </TouchableOpacity>
      </View>

      {/* Rodapé com ano e identificação */}
      <Text style={styles.footer}>© {new Date().getFullYear()} Polícia Militar de São Paulo</Text>
    </ScrollView>
  );
}

// Estilos do componente (React Native StyleSheet)
const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    minHeight: '100%',
    backgroundColor: '#F3F3F3', // cinza claro
    paddingVertical: 30,
    paddingHorizontal: 16,
  },
  header: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 18,
    backgroundColor: '#1A237E', // azul escuro
    paddingVertical: 18,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  logo: {
    width: 60,
    height: 60,
    marginBottom: 6,
    borderRadius: 12,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    textAlign: 'center',
    textShadowColor: '#0008',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  formCard: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 22,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#1A237E22',
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#B0B0B0', // cinza médio
    borderRadius: 10,
    padding: 13,
    marginBottom: 14,
    fontSize: 16,
    backgroundColor: '#F3F3F3', // cinza claro
    color: '#222',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  pickerContainer: {
    width: '100%',
    marginBottom: 14,
  },
  label: {
    fontSize: 15,
    marginBottom: 7,
    color: '#444',
    fontWeight: 'bold',
  },
  pickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 0,
  },
  pickerButton: {
    flex: 1,
    paddingVertical: 10,
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#E5E5E5', // cinza
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  pickerButtonActive: {
    backgroundColor: '#1A237E', // azul escuro
    borderColor: '#1A237E',
  },
  pickerButtonText: {
    color: '#1A237E',
    fontWeight: 'bold',
    fontSize: 15,
  },
  pickerButtonTextActive: {
    color: '#fff',
  },
  button: {
    width: '100%',
    paddingVertical: 15,
    borderRadius: 10,
    backgroundColor: '#1A237E', // azul escuro
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  buttonDisabled: {
    backgroundColor: '#B0B0B0', // cinza médio
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 17,
    letterSpacing: 0.5,
  },
  mensagem: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    padding: 12,
    borderRadius: 10,
    marginBottom: 18,
    maxWidth: 500,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  mensagemIcon: {
    fontSize: 22,
    marginRight: 10,
  },
  mensagemTexto: {
    fontSize: 15,
    color: '#222',
    flex: 1,
    flexWrap: 'wrap',
  },
  erro: {
    backgroundColor: '#FFD6D6', // vermelho claro
    borderColor: '#D32F2F', // vermelho PM
    borderWidth: 1,
  },
  sucesso: {
    backgroundColor: '#E8F5E9', // verde claro
    borderColor: '#388E3C', // verde escuro
    borderWidth: 1,
  },
  footer: {
    marginTop: 10,
    color: '#1A237E',
    textAlign: 'center',
    fontSize: 14,
    alignSelf: 'center',
    marginBottom: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
});