# Lagann Emulator

Emulador de Game Boy Advance e Nintendo DS para Android, em português. Interface própria em HTML, CSS e JavaScript, com os núcleos mGBA e DeSmuME 2015 do [EmulatorJS](https://github.com/EmulatorJS/EmulatorJS) 4.2.3.

**Instalar:** baixe [`apk/Lagann-Emulator.apk`](apk/Lagann-Emulator.apk) no celular (Android 8 ou mais novo). Depois disso, as atualizações chegam pelo próprio app. Nenhum jogo ou BIOS acompanha o projeto.

## Como o app se atualiza

O app compara os próprios arquivos com `app/src/main/assets/www/` da branch `main` e baixa só o que mudou, conferindo cada arquivo pelo SHA-1 do Git. **Publicar uma atualização é só enviar a mudança para a `main`.**

1. Mude os arquivos em `app/src/main/assets/www/`.
2. Aumente a versão em `versao.json` e em `lib.js` (`VERSION`) e escreva as novidades em `versao.json`.
3. Envie para a `main`. No app: **Ajustes → Atualizações → Verificar agora**.

Se a mudança for na parte Android (`app/src/main/java`, `res` ou `AndroidManifest.xml`), também é preciso um APK novo: aumente `versionCode`, coloque o mesmo número em `apkMinimo` no `versao.json`, rode `./build.sh` com a chave oficial e envie o resultado como `apk/Lagann-Emulator.apk`. O app baixa e abre o instalador.

Uma atualização que não abrir é desfeita sozinha. O repositório precisa continuar público e com este nome.

## Pastas

| Pasta | O que é |
|---|---|
| `app/src/main/assets/www` | O app: `home.js` (biblioteca), `play.js` (jogo), `lib.js` (temas, banco), estilos |
| `app/src/main/assets/www/engine` | Motor e núcleos, gerados por `ferramentas/preparar_motor.py` |
| `app/src/main/java` | Casca Android: `MainActivity.java` e `Updater.java` |
| `testes` | Testes do atualizador, no navegador e em Android 15 (rodam no GitHub Actions a cada envio) |

`./build.sh` gera o APK no Ubuntu; os pacotes necessários estão no topo do arquivo. A chave de assinatura (`assinatura/`) fica só com o dono e nunca entra aqui.

## Licença

GNU GPL v3 (`LICENSE`). mGBA: MPL 2.0. DeSmuME: GPL v2. A versão anterior deste projeto (Fire Game) está no histórico, na ramificação `versao-antiga`.
