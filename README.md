# BuracoZero Asfalto

**Exercício individual · Aluno 12**  
**Repositório oficial:** `mvp-aluno12-buracozero` · público · primeiro commit

## Briefing

Buracos em vias públicas e postes apagados causam acidentes e precisam de mapeamento comunitário com evidência fotográfica. O BuracoZero permite que moradores identifiquem a ocorrência, registrem uma foto e compartilhem a localização da via com a comunidade.

**Hardware do tema:** câmera e GPS via `@capacitor/camera` e `@capacitor/geolocation`.  
**Jornada mobile-first:** Login → Feed do Bairro → Reportar Via (Foto + GPS).

## Escopo do MVP

- **Login e cadastro** por e-mail e senha com Supabase Auth.
- **Feed do Bairro** para visualizar registros de buracos e postes apagados compartilhados por usuários autenticados.
- **Reportar Via** com tipo, referência, foto e coordenadas. Cada usuário pode criar, editar e excluir seus próprios relatos.
- O feed reúne os relatos do projeto. Filtro por bairro, mapa interativo e encaminhamento à prefeitura ficam para uma etapa futura.

## Protótipo e entrega

- [Fluxo e planejamento das telas](docs/fluxo.md)
- [Protótipo navegável](docs/prototipo/index.html) · abra o arquivo no navegador. Use **Entrar** e depois **Novo relato**. A câmera e o GPS são simulados, e os relatos de exemplo são fictícios.

### Telas do protótipo

| Login | Reportar Via | Reportar Via com foto |
| --- | --- | --- |
| ![Tela de login do BuracoZero](docs/prints/1.png) | ![Formulário para reportar uma ocorrência](docs/prints/2.png) | ![Formulário com foto anexada e busca do GPS em andamento](docs/prints/3.png) |

## Projeto local

Use Node.js 22 e npm. No PowerShell:

```powershell
npm.cmd install
npm.cmd run dev
```

Abra a URL exibida pelo Vite. Sem as variáveis do Supabase, o app React funciona em modo demonstração, com dados salvos no navegador. No navegador, o seletor de imagens substitui a captura nativa e o GPS depende do contexto seguro e da permissão do dispositivo.

## Supabase

1. Crie um projeto no [painel do Supabase](https://supabase.com/dashboard).
2. Abra **SQL Editor** e execute o SQL da [migração inicial](supabase/migrations/20261127000000_problemas_via.sql). A tabela `problemas_via` segue o card, com `id`, `user_id`, `tipo`, `rua_referencia`, `foto_base64`, `latitude` e `longitude`.
3. Copie `.env.example` para `.env.local`. Preencha a URL e a chave publicável do projeto, depois reinicie o Vite.
4. Em **Authentication → URL Configuration**, ajuste a URL de retorno do navegador para testar a confirmação por e-mail. No Android, confirme a conta no e-mail e então faça login no app.

O RLS libera a leitura para usuários autenticados e restringe criação, edição e exclusão ao dono do relato. A foto e a localização são compartilhadas no feed após a publicação. O cliente usa apenas a chave publicável.

## Android

Com o Android Studio configurado, execute:

```powershell
npm.cmd run build
npx.cmd cap add android
```

No arquivo `android/app/src/main/AndroidManifest.xml`, adicione dentro de `<manifest>`:

```xml
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
```

Depois sincronize e abra o projeto:

```powershell
npm.cmd run android:sync
npx.cmd cap open android
```

No aparelho, teste o cadastro, a captura de foto e localização e a publicação. Faça login com outra conta para verificar a leitura do feed e a restrição das ações ao dono. Consulte a [documentação do Capacitor para Android](https://capacitorjs.com/docs/android).

## Publicação no GitHub

Em uma máquina com Git e GitHub CLI autenticados, inicie o repositório local e publique com o nome do card:

```powershell
git init -b main
git add .
git commit -m "Inicializa MVP BuracoZero Asfalto"
gh repo create mvp-aluno12-buracozero --public --source . --remote origin --push
```

Envie a URL pública e os três prints na resposta da atividade no Classroom.

