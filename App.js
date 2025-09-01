import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Image } from 'react-native';
import { db } from './firebase.js';
import { ref, push } from 'firebase/database';

export default function App() {
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [telefone, setTelefone] = useState('');
  const [placa, setPlaca] = useState('');
  const [modelo, setModelo] = useState('');
  const [tipo, setTipo] = useState('furto');
  const [descricao, setDescricao] = useState('');
  const [mensagem, setMensagem] = useState({ tipo: '', texto: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validação de CPF
  const isValidCPF = (cpf) => {
    cpf = cpf.replace(/[^\d]/g, '');
    if (cpf.length !== 11 || /^([0-9])\1+$/.test(cpf)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += parseInt(cpf.charAt(i)) * (10 - i);
    let firstCheck = (sum * 10) % 11;
    if (firstCheck === 10) firstCheck = 0;
    if (firstCheck !== parseInt(cpf.charAt(9))) return false;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += parseInt(cpf.charAt(i)) * (11 - i);
    let secondCheck = (sum * 10) % 11;
    if (secondCheck === 10) secondCheck = 0;
    return secondCheck === parseInt(cpf.charAt(10));
  };

  // Validação de placa (antiga e Mercosul)
  const isValidLicensePlate = (plate) => {
    const mercosul = /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/i;
    const antigo = /^[A-Z]{3}[0-9]{4}$/i;
    return mercosul.test(plate) || antigo.test(plate);
  };

  // Validação de telefone: 10 ou 11 dígitos
  const isValidPhone = (phone) => {
    const cleaned = phone.replace(/[^\d]/g, '');
    return cleaned.length === 10 || cleaned.length === 11;
  };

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

  const resetForm = () => {
    setNome('');
    setCpf('');
    setTelefone('');
    setPlaca('');
    setModelo('');
    setTipo('furto');
    setDescricao('');
  };

  const handleSubmit = async () => {
    setMensagem({ tipo: '', texto: '' });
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
    setIsSubmitting(true);
    try {
      await push(ref(db, 'denuncias'), {
        nome,
        cpf,
        telefone,
        placa,
        modelo,
        tipo,
        descricao,
        data: new Date().toISOString(),
      });
      setMensagem({ tipo: 'sucesso', texto: 'Boletim de Ocorrência registrado com sucesso!' });
      resetForm();
    } catch (error) {
      setMensagem({ tipo: 'erro', texto: 'Erro ao registrar o boletim. Tente novamente.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
  <Image source={require('./assets/pm.png')} style={styles.logo} />
        <Text style={styles.headerTitle}>Denúncia de Veículo Roubado</Text>
      </View>
      {mensagem.texto ? (
        <View style={[styles.mensagem, mensagem.tipo === 'erro' ? styles.erro : styles.sucesso]}>
          <Text style={styles.mensagemIcon}>{mensagem.tipo === 'erro' ? '❌' : '✅'}</Text>
          <Text style={styles.mensagemTexto}>{mensagem.texto}</Text>
        </View>
      ) : null}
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
        <TouchableOpacity
          style={[styles.button, (!isFormValid() || isSubmitting) && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting || !isFormValid()}
        >
          <Text style={styles.buttonText}>{isSubmitting ? 'Enviando...' : 'Registrar Ocorrência'}</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.footer}>© {new Date().getFullYear()} Policia Militar de São Paulo</Text>
    </ScrollView>
  );
}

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
