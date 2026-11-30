# 開発ガイド

## WSL でのセットアップ

Windows では [WSL 2](https://learn.microsoft.com/ja-jp/windows/wsl/install) の Ubuntu 24.04 LTS を使います。以下のコマンドは Ubuntu の Bash で実行し、リポジトリは `~/projects` など WSL 側のホームディレクトリに置きます。GitHub リポジトリへのアクセス権と [SSH 認証](https://docs.github.com/ja/authentication/connecting-to-github-with-ssh) を用意してください。

```bash
sudo apt update
sudo apt install git curl
mkdir -p ~/projects
cd ~/projects
git clone git@github.com:miya498/stacknote.git
cd stacknote
```

[nvm の公式手順](https://github.com/nvm-sh/nvm#installing-and-updating)で nvm を導入し、新しい Bash を開いてリポジトリのルートで次を実行します。

```bash
nvm install
npm install --global "pnpm@$(cat .pnpm-version)"
sudo apt install "openjdk-$(cat .java-version)-jdk"

node --version
pnpm --version
java -version
javac -version
```

Node.js は `.nvmrc`（表示は先頭に `v` が付きます）、pnpm は `.pnpm-version` と一致することを確認します。Java と javac は `.java-version` のメジャーと一致することを確認します。別のプロジェクトで Node.js を切り替えた後は、リポジトリのルートで `nvm use` を実行します。複数の JDK が導入されている場合は、`sudo update-alternatives --config java` と `sudo update-alternatives --config javac` で JDK 21 を選択できます。

Docker Desktop を使用する場合は [WSL 2 バックエンドと Ubuntu 連携](https://docs.docker.com/desktop/features/wsl/)を有効にし、Ubuntu 側で `docker compose version` を確認します。Docker Compose は PostgreSQL などの開発用サービスを再現するために使用します。現時点のセットアップはツールの導入と確認までです。アプリの起動手順は Compose とアプリの構成が揃った時点で追加します。

## バージョン管理と CI

| ツール | バージョン指定 | WSL と GitHub Actions での適用方法 |
| --- | --- | --- |
| Node.js | `.nvmrc` で 24 系のパッチまで固定 | WSL の nvm と CI の `actions/setup-node` が同じファイルを読む |
| pnpm | `.pnpm-version` でパッチまで固定 | WSL と CI で同じファイルを読み、npm から指定バージョンを導入する |
| Java | `.java-version` で JDK 21 に固定 | WSL は Ubuntu の OpenJDK、CI は `actions/setup-java` で Temurin を使う。各配布元の 21 系の更新を取り込む |

バージョンの更新は指定ファイルを変更する PR で行い、WSL と CI で確認します。フロントエンドの依存関係を追加したら `pnpm-lock.yaml` をコミットし、CI では `pnpm install --frozen-lockfile` を使います。現在の [Repository checks](../.github/workflows/repository-checks.yml) は PR と `main` への push で差分の空白とツールのバージョンを確認します。

## 改行とフォーマット

- `.gitattributes` でテキストファイルの改行を LF に揃えます。Git がバイナリと判定したファイルはそのまま扱います。
- `.editorconfig` に対応するエディタを使い、UTF-8、LF、ファイル末尾の改行、行末空白の除去を適用します。インデントはスペース 2 つ、Java は 4 つです。
- PR を作成する前に `git diff --check` と `git diff --cached --check` を実行します。

## GitHub Flow とコミット規約

1. 対応する Issue を確認し、最新の `main` から Issue 単位でブランチを作ります。Issue #3 の例は `chore/3-development-setup` です。
2. 変更内容に応じて関連するテストとドキュメントを更新し、確認結果を記録します。
3. 作業ブランチを push して `main` 向けに PR を作成します。PR テンプレートに変更内容、関連 Issue・要件、確認結果を記載します。マージで Issue が完了する場合は PR 本文に `Closes #3` のように記載します。
4. レビューと CI の成功を確認してマージし、作業ブランチを削除します。`main` への直接 push は原則行いません。

コミットは [Conventional Commits](https://www.conventionalcommits.org/ja/v1.0.0/) の `<type>(<scope>): <概要>` に従い、概要は日本語で簡潔に書きます。スコープは省略できます。例は `chore: 開発環境のバージョンを固定する` と `docs: セットアップ手順を追記する` です。

## 秘密情報の管理

- 開発用のパスワードやトークンはローカルの `.env` や環境変数で管理します。`.gitignore` は `.env` と `.env.*` を除外します。共有用の `.env.example` には変数名とダミー値だけを記載します。
- CI やデプロイで必要な秘密情報は GitHub Actions Secrets で管理し、必要なジョブだけに渡します。開発用と本番用の認証情報を分け、ログ、Issue、PR に実値を載せません。
- コミット前に `git diff --cached` を確認します。追跡済みファイルには `.gitignore` が効きません。秘密情報を誤ってコミットした場合は、漏えいした値を失効させ、再発行します。
