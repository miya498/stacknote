# StackNote システム構成・技術選定

| 項目 | 内容 |
| --- | --- |
| バージョン | v0.1-draft |
| 作成日 | 2026-12-01 |
| ステータス | レビュー用ドラフト |
| 対象 | [Issue #5](https://github.com/miya498/stacknote/issues/5) |
| 前提資料 | [要件定義書](requirements.md)、[開発ガイド](development-guide.md)、[AGENTS.md](../AGENTS.md)、[README](../README.md) |

## 1. 目的と設計範囲

StackNoteは、開発者本人が技術記事を記録・分類・検索する非公開Webアプリケーションである。本書は、フロントエンド、バックエンド、DB、実行環境の責務と境界を定める。

Issue #5の設計相談で合意した構成を文書化する。設計方針の合意と、本書のレビュー完了は区別する。参照した要件定義書は `v1.0-draft` で、MVP・非機能要件等にレビュー待ちの記載がある。本書によって、それらすべてを承認済みへ変更するものではない。

APIのエンドポイント・入出力、DBスキーマ、セキュリティ設定、インフラ設定の詳細は、それぞれの設計で決定する。以下の構成例は実装済みの構成ではない。

## 2. アーキテクチャ方針

- React SPAをCSR（ブラウザ側レンダリング）で提供し、Spring BootのREST APIを呼び出す。
- バックエンドは単一のアプリケーションとして配置する。機能ごとの境界を設ける、モジュラーモノリスを志向した構成とする。
- Package by Featureで機能をまとめ、その内部をController・Service・Repositoryの3層に分ける。
- PostgreSQLを永続データの正とし、フロントエンドのキャッシュは再取得可能な一時データとして扱う。
- 開発・本番とも、ブラウザからは同一オリジンの相対パス `/api` を使う。
- 初期は1ユーザー・単一バックエンドインスタンスを想定し、分散システムや高可用性構成を導入しない。
- 開発と本番の設定・秘密情報・データを分離する。

単一アプリケーションにすることで配置やトランザクションを扱いやすくし、機能ごとの境界によって変更箇所を追いやすくする。一方、モジュールの独立した配置・拡張はできず、境界の維持には実装とレビューの規律が必要となる。

## 3. システム構成図

### 3.1 論理構成

```mermaid
flowchart TD
  User["PC・スマートフォンのブラウザ"] --> SPA["React SPA / CSR"]
  SPA -->|"同一オリジン /api・JSON・Cookie"| Security["Spring Security"]
  subgraph Backend["単一のSpring Bootアプリケーション"]
    Security --> Controller["機能別Controller"]
    Controller --> Service["機能別Service・トランザクション"]
    Service --> Repository["機能別Repository"]
    Service --> Entity["JPA Entity / ドメインモデル"]
    Session["組み込みTomcatのHttpSession・メモリ内"]
    Security --- Session
  end
  Repository --> DB[("PostgreSQL")]
```

### 3.2 開発構成

```mermaid
flowchart TD
  Browser["開発用ブラウザ"] -->|"開発用オリジン"| Vite
  subgraph Local["Local: WSL2 / Ubuntu"]
    Vite["Vite開発サーバー・React"]
    Vite -->|"/apiをプロキシ"| Boot["Spring Boot / dev"]
    Boot --> DevDB[("開発用PostgreSQL / Compose")]
    DevDB --> DevVolume["開発専用Volume"]
  end
  PR["GitHub Pull Request"] --> CI["GitHub Actions / CI"]
  CI --> Tests["静的解析・ビルド・テスト"]
```

ViteとSpring Bootはローカルで起動し、DB等の開発用サービスをDocker Composeで再現する。ブラウザはAPIへ直接別オリジンで接続せず、Vite経由でアクセスする。ポート番号やCompose設定は環境構築時に確定する。

### 3.3 本番構成

```mermaid
flowchart TD
  Client["本人のPC・スマートフォン"] --> Tailnet["Tailscaleの非公開ネットワーク"]
  Tailnet -->|"HTTPS"| Entry["HTTPS入口・TLS終端の配置は未決定"]
  subgraph Home["自宅PC / 本番専用Composeプロジェクト"]
    Entry --> Nginx["Nginx"]
    Nginx -->|"画面・静的アセット"| Static["Reactビルド成果物"]
    Nginx -->|"/api"| Boot["Spring Boot / prod・単一インスタンス"]
    Boot --- Session["Tomcat HttpSession・メモリ内"]
    Boot --> DB[("本番用PostgreSQL")]
    DB --> Volume["本番専用の永続Volume"]
  end
  DB -. "バックアップ方式は運用設計で決定" .-> Backup["別媒体・別障害領域への保管"]
```

図のHTTPS入口は論理的な役割であり、別コンテナの採用を意味しない。Nginxで終端するかTailscale側の機能を利用するか、入口から各プロセスへの通信をどう保護するかは未決定とする。一般公開・ルーターのポート開放は前提とせず、DBや内部管理ポートを外部へ直接公開しない。

## 4. コンポーネントの責務

| コンポーネント | 責務 |
| --- | --- |
| React SPA | 画面表示、画面遷移、フォーム、操作状態、API結果の表示 |
| TanStack Query | サーバーデータの取得・一時キャッシュ・更新後の再取得 |
| Vite | 開発時の配信・更新反映・APIプロキシ、フロントエンドのビルド |
| Nginx | 本番の静的配信、SPAの画面URLへの対応、/apiの転送 |
| Spring Security | 認証・認可、セッションとの連携、CSRF等の防御 |
| Controller | HTTP入出力、DTOへの変換、入力形式の検証、Serviceの呼び出し |
| Service | ユースケース・業務ルール、本人のデータへのアクセス確認、トランザクション |
| Repository | DBへのアクセス、検索条件・ページング・ソートの実行 |
| JPA Entity | 永続化対象の状態と、その状態に関する業務ルール |
| PostgreSQL / Flyway | データと整合性制約の保持 / スキーマ変更の履歴管理 |
| GitHub Actions | 自動チェック・ビルド・テスト。CDの具体方式は別途設計 |
| Tailscale | 本人の端末から本番へのネットワークアクセスを制限 |

画面上の認証表示やZodの検証だけを信頼せず、バックエンドで認証・認可・入力検証を実施する。検索・絞り込み・ページングはバックエンドで行う。

## 5. フロントエンド設計

### 5.1 機能単位の構成

React・TypeScript・Viteを採用し、React Routerで画面遷移を管理する。個人向け非公開アプリでSEOを主目的としないため、初期はSSRを導入せず、SPA / CSRで構成する。初回のJavaScript取得量や画面表示性能は、実装後に確認する。

```text
frontend/src/
  app/                 # ルーター・Provider・アプリ全体の組み立て
  features/
    auth/              # 認証・パスワード変更
    articles/          # 記事・検索・下書き・お気に入り
    categories/
    tags/
    templates/         # 標準テンプレート
  shared/
    api/               # Fetch共通処理・エラー変換
    ui/                # 共通UI・shadcn/ui由来の部品
    lib/               # 汎用処理
```

各featureにAPI呼び出し、Query定義、フォームスキーマ、コンポーネント等を置く。共通化は実際に複数機能で使うものに限る。feature間で内部実装を直接参照し合う構成を避け、必要な連携は公開する窓口やappでの組み立てに寄せる。詳細なファイル名・公開方法は実装時に定める。

### 5.2 状態の分類

| 状態 | 管理方法 | 例 |
| --- | --- | --- |
| サーバー状態 | TanStack Query v5 | 記事一覧・詳細、カテゴリ、タグ |
| フォーム状態 | React Hook Form + Zod | 入力値、エラー、変更有無、送信状態 |
| 画面内の状態 | useState | ダイアログの開閉等 |
| 複数画面で共有する状態 | useContext | テーマ、認証状態を参照する窓口等 |
| URLで表す状態 | React Router | 検索・絞り込み・ページ位置等（形式は画面設計で決定） |

認証状態の表示とサーバー側の認可を区別する。同じAPI結果をContextにも重複保存せず、サーバー状態の管理先を一つにする。未保存変更の警告にはフォームの変更状態を利用し、遷移制御の詳細は画面設計で定める。

### 5.3 API呼び出し・キャッシュ

- native Fetchを共通の窓口で扱い、HTTP失敗を検出して画面用のエラーへ変換する。Cookie・CSRFトークンの扱いもこの窓口で統一する。
- Query Key Factoryを用意し、一覧・詳細・検索条件・ページ・ソート等をキーで区別する。非公開データのキーには認証主体を識別できる情報を含め、セッションIDは含めない。
- 更新は原則としてサーバーの成功応答を待つ悲観的更新とする。Issue #6での合意に基づき、お気に入り登録・解除のみ楽観的更新を採用する。更新前のキャッシュを退避し、失敗時に復元・通知する。通常更新の成功時および楽観的更新の完了時は関連Queryをinvalidateし、必要に応じて再取得する。並行更新や認証失効時に古い状態を復活させない。詳細は [画面設計書](screen-design.md) を参照する。
- 記事の更新では一覧・詳細に加え、カテゴリ・タグの記事数など影響先も確認する。分類の名称変更・削除も記事の表示に影響する。
- キャッシュはメモリ内のみとし、localStorage・IndexedDB等へ永続化しない。
- ログアウト・セッション失効の検知時は、進行中の非公開Queryをキャンセルし、非公開キャッシュと認証表示をクリアする。遅れて完了した通信で以前のデータを復活させない。ログアウト時はサーバー側でもセッションを無効化する。
- 認証切れと権限不足・CSRFエラーを区別し、すべての403をセッション失効として処理しない。

| 設定 | 暫定値・方針 |
| --- | --- |
| 記事のstaleTime | 30秒 |
| カテゴリ・タグのstaleTime | 5分 |
| gcTime | 5分 |
| 取得処理のリトライ | 一時的な通信障害・サーバー障害のみ最大1回 |
| 認証・認可・入力エラー | 自動リトライしない |
| 更新処理 | 自動リトライを初期は行わず、結果を表示する |

staleTimeは再取得が必要と判断するまでの時間、gcTimeは利用されなくなったキャッシュの保持時間である。上記は性能保証や確定値ではなく、実装・操作確認で調整する。再フォーカス等による再取得条件、タイムアウト、対象ステータスの詳細も実装時に確認する。

## 6. バックエンド設計

### 6.1 Package by Featureと3層

```text
backend/src/main/java/<base-package>/
  auth/
  article/
    controller/
    dto/
    service/           # 外部機能に公開する窓口もここで定義
    repository/
    entity/
  category/
  tag/
  template/
  common/              # 共通例外処理など
  config/              # Security等の設定
```

上記は境界を示す例であり、モジュール名・基底パッケージ・最終配置は実装時に決める。小さな機能で空の層やクラスを機械的に増やさない。

ControllerからService、ServiceからRepositoryへ依存する。Controllerに業務処理やRepository操作を置かず、RepositoryからServiceへ逆向きに依存させない。

### 6.2 実装規約とモデル

- Java 21・Spring Boot・Gradle・Spring Data JPA・PostgreSQL・Flywayを採用する。
- 依存性注入はコンストラクタDIとする。
- Serviceは具象クラスを基本とし、実装が一つで置き換えの必要もない段階でインターフェースを増やさない。
- HTTP入出力のDTOはrecordを基本とし、JPA EntityをそのままJSONとして返さない。
- 初期はJPA Entityをドメインモデルとしても扱い、Entityとは別の同形モデルを一律には作らない。
- Jakarta Bean Validationで入力制約を検証し、Service・Entityで業務上の妥当性を検証する。Zodはサーバーの検証を代替しない。
- Serviceをトランザクション境界とし、複数のDB操作からなる一つのユースケースをまとめる。読み取り専用の指定も用途に応じて行う。
- スキーマ変更はFlywayで履歴化する。テーブル・関連・制約・インデックス・削除方式はDB設計で定義する。

Entityとドメインモデルの兼用はコード量を抑える一方、業務モデルがJPAに依存する。業務ルールが複雑化し、その依存が変更やテストの障害になる場合に分離を再検討する。

### 6.3 モジュール間の連携

他モジュールのRepositoryを直接呼ばず、公開Service契約を介して連携する。ここでいう「契約」は公開する操作・引数・戻り値・失敗条件であり、Javaのinterface作成を必須にするものではない。モジュール外へEntityやRepositoryを公開することを避け、DTOやID等で受け渡す。

循環依存を作らず、連携が複雑になる場合はユースケースの責務や境界を見直す。複数モジュールの更新が一体である場合は、呼び出し元ユースケースのServiceがトランザクションを統括する。カテゴリ・タグ削除時に記事を残す処理等の具体的な依存方向・整合性確保はDB・詳細設計で決める。

初期はSpring Modulith等の境界検証基盤を導入せず、パッケージ構成とレビューで維持する。境界違反が増える場合に検証の自動化を再検討する。

### 6.4 例外とエラー応答

Controllerへ到達する処理の例外はRestControllerAdviceで集約し、ProblemDetailを基本としたJSONのエラー応答へ変換する。内部例外や秘密情報をそのまま返さない。

Spring Securityのフィルターで生じる認証・認可エラーはControllerAdviceだけでは扱えないため、AuthenticationEntryPoint・AccessDeniedHandler等を別途設計する。SPAが扱えるよう、APIではHTMLへのリダイレクトに依存しない。エラーコード・入力項目エラー・HTTPステータスの対応はAPI・セキュリティ設計で揃える。

## 7. API通信方式

REST / JSONを採用し、API仕様をOpenAPIで記録する。具体的なエンドポイント、ステータス、ページング形式、検索条件、DTO、エラー拡張項目はAPI設計で決める。OpenAPIの管理方法、Swagger UIの公開範囲、生成ツールは未決定とする。

開発時はVite、本番はNginxが `/api` をSpring Bootへ転送し、フロントエンドは相対パスを使う。同一オリジンによってCookieとCORSの設定を単純にするが、CSRF対策は引き続き必要である。別オリジン構成が必要になった場合のみ、CORSの許可範囲を明示的に設計する。

NginxのSPA向けフォールバックは画面URLに適用し、APIエラーをindex.htmlへ置き換えない。具体的なルーティング設定はインフラ設計で確認する。

## 8. 認証・セッション管理

Spring Securityによるセッション認証を採用する。ログイン成功後の認証状態を組み込みTomcatのHttpSessionに保持し、ブラウザは `JSESSIONID` Cookieを送信する。パスワードやセッションIDをJavaScriptの永続ストレージで管理しない。

初期はTomcatプロセス内のメモリに保存し、再起動・再配置ではセッションを引き継がず再ログインとする。再起動をまたぐセッションの永続化・復元は行わない。具体的なTomcat設定は環境構築時に確認する。Redis・Spring Sessionは初期導入しない。

この方式は運用対象を減らせる一方、再起動でログイン状態を失い、複数インスタンスでセッションを共有できない。無停止配置や複数インスタンスが必要になった段階で保存先を再検討する。

以下の安全性を実装する方針とし、設定値・方式はセキュリティ設計で決定する。

- パスワードのハッシュ化、初期アカウントの安全な作成、ログイン失敗時の制限。
- セッション期限、ログアウト時の失効、セッション固定攻撃対策。
- 本番CookieのHttpOnly・Secure・適切なSameSite属性。
- CSRFトークンの取得・送信・更新、認証状態変更時の扱い。
- 本人のデータへの認可、パスワード変更後のセッションの扱い、管理者による復旧手順。
- Markdown表示時のXSS対策、危険なリンク・生HTMLの制限。

Tailscaleによるネットワーク制限とアプリケーションの認証・認可を併用する。同一オリジンや非公開ネットワークを理由に防御機能を省略しない。

## 9. 環境分離・運用境界

| 環境 | 用途 | 実行方針 |
| --- | --- | --- |
| Local | 開発・デバッグ | WSL2 / Ubuntu 24.04 LTS。手順は開発ガイドを正とする |
| CI | 自動検証 | GitHub Actions。アプリ用のチェックは構築に合わせて追加 |
| Staging | リリース前の独立環境 | 初期は設けず、Local・CIで検証する |
| Production | 本人の日常利用 | 自宅PC / Docker Compose。ホストOS・実行基盤は別途決定 |

同一PCで稼働させる場合も、Composeプロジェクト、ネットワーク、ポート、DB、Volume、設定、秘密情報を開発・本番で分離する。Spring Profilesと環境変数を使い、開発・テストから本番DBへ接続しない。本番の接続情報を開発設定の既定値にしない。

Composeの停止・初期化操作は対象プロジェクトを明示する。名前の分離は誤操作防止の一部であり、同一ホストのディスク・OS・電源の障害を分離するものではない。

本番DBは専用Volumeに永続化し、バックアップ・復元確認を行う。保存先・頻度・保持期間・RPO / RTOは運用設計で確定する。自宅PCの停止・スリープ・回線障害等による利用停止は想定するが、許容時間は未決定とする。

秘密情報の実値をGitへ保存せず、開発ガイドに従って環境変数等で管理する。DBや内部管理ポートを外部へ直接公開しない。CI用・本番用の権限と秘密情報を分け、信頼できないPRコードを本番権限で実行しない。デプロイ・ロールバック・DB変更の復旧方式はCI/CD・運用設計で決める。

追加の月額契約費は原則0円を目標とする。電気代・機材・バックアップ媒体等を含む総費用0円を保証しない。

## 10. 技術スタックと選定理由

### 10.1 アプリケーション

| 領域 | 採用技術 | 理由・主な制約 |
| --- | --- | --- |
| 開発・ビルド | Node.js 24 / pnpm / Vite | 既存の開発環境と統一。Node.jsは本番SPAの配信には不要 |
| UI・型 | React / TypeScript | 部品単位のUI設計と型による変更確認 |
| 画面遷移 | React Router | SPAのURLと画面を管理 |
| サーバー状態 | TanStack Query v5 | 取得状態・キャッシュ・再取得を集約。キーと失効の設計が必要 |
| フォーム | React Hook Form / Zod | 入力状態と実行時検証を整理。バックエンド検証も必要 |
| ローカル状態 | useState / useContext | 初期の共有状態をReact標準機能で扱う |
| UI部品・CSS | shadcn/ui / Tailwind CSS | 共通部品・見た目を揃える。取り込んだ部品の保守も必要 |
| HTTP | native Fetch | 標準APIを使い、失敗応答等は共通処理で補う |
| バックエンド | Java 21 / Spring Boot / Gradle | Springの認証・Web・永続化基盤を利用し、ビルドを統一 |
| 永続化 | Spring Data JPA / PostgreSQL | リレーショナルな記事・分類を管理。SQL・取得性能の確認は必要 |
| スキーマ変更 | Flyway | DB変更を履歴化し、環境間で適用手順を揃える |
| 認証 | Spring Security / HttpSession | 初期の単一インスタンスで構成を抑える |
| 入力検証 | Jakarta Bean Validation | サーバー側の入力制約を宣言的に記述 |
| API仕様 | OpenAPI | フロントエンド・バックエンド間の契約を文書化 |

### 10.2 品質・実行環境

| 領域 | 採用技術 | 対象・目的 |
| --- | --- | --- |
| フロントエンド単体・UI | Vitest / React Testing Library | ロジックとユーザー操作の検証 |
| バックエンド単体 | JUnit / Mockito | Service・業務ルールの検証 |
| API | MockMvc | HTTP入出力・入力検証・認証・認可 |
| DB結合 | Testcontainers | 実際のPostgreSQLでRepository・Flywayを検証 |
| E2E | Playwright | ログインから記事作成・検索等の主要導線 |
| 静的解析・整形 | ESLint / Prettier / Checkstyle | コード品質・書式の統一 |
| 依存関係の更新 | Dependabot | 更新・脆弱性情報への継続対応。設定は今後追加 |
| 開発環境・コンテナ | WSL2 / Docker / Docker Compose | 開発用サービスと本番構成の再現 |
| 本番の入口 | Nginx / Tailscale / HTTPS | SPA配信・API転送・非公開アクセス・通信保護 |
| 自動検証 | GitHub Actions | PRでのチェックを継続。CD方式は未決定 |

現時点のRepository checksは差分の空白とツールチェーンの確認であり、上記のアプリテスト基盤がすべて実装済みという意味ではない。テストでは正常系に加えて認証・認可、CSRF、入力不正、Markdown、分類削除時の整合性、キャッシュ失効等を重点確認する。

Node.js・pnpmの厳密な指定は既存の `.nvmrc`・`.pnpm-version` を正とし、Javaは `.java-version` の21系を使う。合意済みのTanStack Query v5を含め、その他のライブラリ・DB・コンテナの厳密なバージョンと互換性は環境構築時に確定する。依存関係追加後はlockfile等で再現性を確保する。

## 11. 初期導入を見送る技術

| 技術・方式 | 見送り理由 | 再検討の契機 |
| --- | --- | --- |
| マイクロサービス | 初期規模に対して通信・配置・整合性の運用負荷が大きい | 独立した配置・拡張が必要になった場合 |
| Redis / Spring Session | インメモリセッションで開始できる | セッション共有・再起動時の引継ぎが必要な場合 |
| Spring Modulith | まずパッケージとレビューで境界を維持する | 境界検証の自動化が必要な場合 |
| Redux / Zustand | 初期はQuery・フォーム・React標準機能で管理できる | クライアント共有状態が複雑化した場合 |
| Axios | Fetchと小さな共通処理で開始できる | 通信要件が複雑化した場合 |
| SSR基盤 | 非公開の個人利用でSEOを主目的としない | 表示性能等の測定で必要性が確認された場合 |
| Kubernetes | 単一ホスト・小規模構成に対して運用負荷が大きい | 配置規模が拡大した場合 |
| Terraform | 初期のクラウド基盤がない | クラウド移行時 |
| 独立Staging | 初期のコスト・管理対象を抑える | 本番相当の継続検証が必要な場合 |

## 12. 未決事項と後続設計

以下を未決のまま既定値で確定扱いにせず、関係する実装に入る前に確認する。後続の文書名は要件定義書の構成案に対応し、すべてが作成済みではない。

| 項目 | 現時点の境界・案 | 決定先・時期 |
| --- | --- | --- |
| 要件の最終レビュー | 要件定義書のMVP・非機能値に承認待ち記載あり | 要件レビュー / TBD001 |
| 技術の厳密なバージョン | 既存ツール指定を尊重。他の依存は互換性を確認 | 環境構築前 / TBD007 |
| キャッシュ設定 | 第5章の時間・再取得条件・リトライは暫定 | フロントエンド実装・操作確認 |
| API契約 | URL、DTO、エラー、検索・ページング、OpenAPI管理方式 | api-design.md / TBD004 |
| DB構造・モジュール連携 | テーブル、関連、削除、制約、索引、依存方向 | database-design.md・詳細設計 / TBD003・012 |
| 認証・セキュリティ詳細 | 期限、Cookie、CSRF、試行制限、初期アカウント、復旧等 | security-design.md / TBD005 |
| 本番アクセス・TLS | Tailscale・HTTPS・同一オリジン。終端位置、証明書、転送設定、ACL等は未決定 | infrastructure-design.md・security-design.md / TBD009 |
| 本番ホスト・環境分離設定 | OS・WSL2・Docker構成、Compose名、ポート、Volume、秘密情報の注入 | infrastructure-design.md / TBD002 |
| デプロイ | Runner・レジストリ・承認・ロールバック方式 | cicd-design.md / TBD008・011 |
| バックアップ・稼働方針 | 保存先、頻度、保持、暗号化、復元、RPO / RTO | operations-guide.md / TBD010 |
| 性能・テスト条件 | 500ms・2秒・10,000件は暫定目標 | testing-strategy.md / TBD006 |
| Markdown・入力・画面 | 方言、表示ライブラリ、サニタイズ、入力制約、遷移 | screen-design.md・詳細設計 / TBD003・012 |

重要な判断は、本書で背景・採用理由・トレードオフを追える間は本書で管理する。独立して経緯を残す必要が生じた変更や代替案の比較は、必要に応じて `docs/adr/` に記録する。今回、新たなADRファイルは追加しない。

## 13. 要件との対応

| 要件ID | 要件の要点 | 本書の対応箇所・後続成果物 |
| --- | --- | --- |
| NFR013 | フロントエンド・バックエンドの責務分離 | 第2〜7章。SPAとREST APIの境界、DTO・責務を定義 |
| NFR014 | バックエンドの3層構成 | 第6章。機能単位でController・Service・Repositoryを配置 |
| NFR015 | API仕様の文書化 | 第7・10・12章。OpenAPIを採用し、詳細はAPI設計へ |
| NFR021 | 開発・本番の設定とデータ分離 | 第3・9章。Compose・DB・Volume・ネットワーク・秘密情報を分離 |
| TBD007 | バージョン・ライブラリ | 第10・12章。採用技術と既存バージョン指定、未確定範囲を区別 |
| TBD009 | 本番アクセス・HTTPS | 第3・7〜9・12章。同一オリジン・Tailscale・HTTPS、TLS詳細を後続へ |

関連して、NFR016〜020の品質・CI・再現性を第9〜10章、NFR022〜025とSEC001〜015の安全性・運用を第7〜9・12章で扱う。これは対応方針の整理であり、要件の実装・検証完了を示さない。

## 14. 改訂履歴

| バージョン | 日付 | 変更内容 |
| --- | --- | --- |
| v0.1-draft | 2026-12-01 | Issue #5の合意済み構成を文書化。論理・開発・本番の構成図、責務、選定理由、未決事項、要件対応を追加。レビュー待ち |
| v0.1-draft（追記） | 2026-12-02 | Issue #6との整合性確保のため、お気に入りのみ楽観的更新とする方針へ変更 |
