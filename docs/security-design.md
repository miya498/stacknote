# StackNote 認証・セキュリティ設計

| 項目 | 内容 |
| --- | --- |
| バージョン | v0.1-draft |
| 作成日 | 2026-12-03 |
| ステータス | レビュー用ドラフト |
| 対象 | [Issue #8](https://github.com/miya498/stacknote/issues/8) |
| 関連資料 | [要件定義書](requirements.md)、[構成設計](architecture.md)、[画面設計](screen-design.md)、[DB設計](database-design.md)、[API設計](api-design.md)、[開発ガイド](development-guide.md)、[AGENTS.md](../AGENTS.md) |

## 1. 目的・前提

個人の技術記事を扱う非公開アプリケーションとして、認証・認可・セッション・Webセキュリティを設計し、実装と検証の基準を定める。対象は F001、F029、SEC001–015、TBD005 および関連する非機能要件。設計相談で合意した14項目を記録する。実装・テスト済みという意味ではない。

- 初期は1ユーザー、単一のSpring Boot / 組み込みTomcat、PostgreSQL、React SPA、Nginx、Docker Compose。Tailscaleの非公開ネットワークとアプリケーションの認証・認可を併用する。
- メールアドレス＋パスワードによるセッション認証。JWT、外部IdP、Remember Me、一般登録、メール再設定、MFAはMVP外。
- 開発時はVite、本番ではNginxを介し、ブラウザからは同一オリジンの相対パスを使う。業務・認証APIはAPI設計に従い /api/v1 配下。TLS終端位置はインフラ設計で確定する。
- セッション・CSRF・試行情報は単一プロセス内に保持する。PostgreSQLは永続的なユーザー・記事等のデータを管理する。Spring Session、Redis、セッション用DBテーブルは追加しない。
- API設計第6章、DB設計第3.1節、画面設計の認証・Markdownに関する暫定記述を本書で具体化する。既存の業務API、スキーマ、画面遷移は原則変更しない。新規の具体値・契約上の補足は第16章でレビュー対象として区別する。

~~~mermaid
flowchart LR
    Browser["React / PC・スマートフォン"]
    Edge["Vite (dev) / Nginx (prod)"]
    Filter["Spring Security / JSON認証・CSRF"]
    Service["Controller / Service / Repository"]
    DB[("PostgreSQL / users・記事等")]
    Session["Tomcat HttpSession / 認証・CSRF"]
    Limit["Caffeine / 試行情報"]
    Browser -->|"同一オリジン・Cookie・CSRFヘッダー"| Edge
    Edge -->|"/api/v1"| Filter
    Edge -->|"HTML / JS / CSS"| Browser
    Filter --> Service --> DB
    Filter --- Session
    Filter --- Limit
~~~

本書の主要な脅威は認証情報漏えい、オンライン総当たり、セッション固定・窃取、CSRF、IDOR、XSS、クリックジャッキング、設定不備。Tailscaleのみを信頼しない。サーバー管理者権限・端末自体の侵害にはOS、端末ロック、パッチ管理等も必要であり、本書の対策だけで防げるとはしない。

## 2. 設計判断① 初期アカウント

ApplicationRunnerによる起動時初期化を採用する。SQL手動登録や専用登録CLIより、開発環境の再現性と起動ライフサイクルの学習を優先した。

| 設定名（案） | 用途 |
| --- | --- |
| STACKNOTE_BOOTSTRAP_ENABLED | 既定false。明示的な初期化許可 |
| STACKNOTE_INITIAL_EMAIL | 初期ログイン識別子 |
| STACKNOTE_INITIAL_PASSWORD | 初期パスワード。秘密情報として取り扱う |

1. Flywayによるマイグレーション成功後、トランザクション内でユーザーの有無を確認する。
2. 初期化が無効なら登録しない。ユーザーが存在せず利用可能なアカウントがない場合は、通常利用を開始せず設定不備として扱う。
3. 有効な場合は入力を検証し、ユーザーが存在しないときだけハッシュ化して登録する。既存ユーザーのパスワードやメールは上書きしない。
4. 登録完了後、管理者は初期化を無効にし、初期認証情報を設定・コンテナ環境から除去して再作成する。初期化中は外部へのサービス公開を開始しない。設定不足時は起動失敗とする。

公開登録APIやデフォルトパスワードを設けない。初期化は単一インスタンスで実行する。メールの一意制約を利用し、並行初期化や複数ユーザーが存在する異常状態は自動で修復しない。秘密情報の実値・ハッシュをログに出さない。

## 3. 設計判断② パスワードの保存・入力

Argon2id と DelegatingPasswordEncoder を採用する。BCryptやPBKDF2も候補だが、新規開発ではメモリ負荷を持つArgon2idを優先する。

- DB設計の users.password_hash VARCHAR(255) にアルゴリズム識別子を含むハッシュを格納する。形式は例として {argon2}$argon2id$...。識別子とEncoderの対応は明示し、encodeに使用する既定EncoderもArgon2idとする。未知の識別子は拒否し、平文照合等へのフォールバックは設けない。
- 初期化、変更、復旧は同一のPasswordEncoderとポリシーを利用する。SaltはEncoderに生成させる。平文、復号可能な暗号文、単純なSHA-256等を保存しない。
- Argon2idの最低検討値はOWASPの m=19 MiB、t=2、p=1。採用するSpring Security・Bouncy Castleの互換性、実行環境での応答時間・メモリ使用量・並行処理を測定し最終値を決める。既定パラメータに依存せず、生成されたハッシュがDBカラムに収まることを検証する。
- ログイン時は matches を利用する。将来のパラメータ変更・移行は明示的に設計し、古いハッシュの扱いを決める。認証済みPrincipalやDTOにハッシュを保持・返却しない。

入力契約の補足（レビュー案）：

| 項目 | 方針 |
| --- | --- |
| メール | 前後空白除去、Locale.ROOTで小文字化、最大254文字、形式検証。登録・照合・制限キーで同じ正規化。MVPのログイン識別子として扱い、一般的なメール配送の同値性を保証するものではない |
| 新規パスワード | 15〜128 Unicodeコードポイントを初期案とする。スペースやUnicodeを許可し、複雑性ルール・定期変更を強制しない。トリム・切り詰めをしない。よく使われるパスワードの拒否方法は実装前に確認 |
| 現在・ログイン用パスワード | 必須、上限128コードポイントを初期案とする。既存のパスワードを新規用の最小長で拒否しない |
| 確認欄 | 新しいパスワードと完全一致することをサーバーでも検証 |

ログイン入力のサイズ上限は認証フィルターでも適用し、巨大なJSONや高負荷の同時ハッシュ計算を制限する。エラー本文へ入力値を反映しない。パスワードマネージャーの利用を妨げない。

## 4. 設計判断③ パスワード変更・復旧

### 4.1 通常変更（F029）

認証済みユーザーのみ PUT /api/v1/auth/password を実行できる。CSRF検証を必須とする。

1. Principalから取得したユーザーIDでDBのユーザーを取得する。現在のパスワードの一致、新しいパスワードと確認欄の一致、ポリシーを検証する。
2. 新しいハッシュを生成し、同一トランザクションでユーザーEntityを更新する。DB設計の @Version によって同時変更を検出する。クライアントからversionやuserIdは受け取らない。楽観的ロック競合は409 USER_VERSION_CONFLICT。
3. コミット成功後に当該ユーザーの全認証済みセッション（操作中の端末も含む）を無効化する。現在のCookieも削除する。ロールバック時は変更成功として扱わない。
4. 204を返す。Reactはパスワード入力・認証状態・CSRFトークン・非公開キャッシュを破棄し、再ログインを案内する。

ログインと変更処理を同一ユーザー単位で直列化する等により、古いパスワードの照合直後に変更が完了し、古い資格情報に基づくセッションが後から登録される競合を防止する。認証成功からセッション登録までを保護対象とする。失効済みセッションで開始済みの処理は一律に取り消せないため、失効後の新規アクセス拒否を保証し、並行する更新処理の境界は実装テストで検証する。

### 4.2 管理者専用CLIによる復旧

サーバー管理者だけが実行できる非Webのコマンドを採用する。起動時リセット・手動SQL更新より、特権操作の分離と誤操作防止を優先する。以下は将来のコマンド例（未実装）。

~~~bash
docker compose stop backend
docker compose run --rm backend reset-password
docker compose start backend
~~~

- CLIはWebサーバーを起動せず、対象ユーザーを確認し、新しいパスワードをエコーなしの対話入力で2回受け付ける。引数、履歴、ログへ残さない。
- 同じ入力検証、PasswordEncoder、トランザクション、@Version、監査日時更新を利用する。成功/失敗の終了コードを分ける。
- バックエンド停止を確認した状態で実行する。通常アプリ再起動によって全インメモリセッションを破棄する。CLI失敗時は原因確認後に通常サービスを復旧する。
- CLI実行権限・DB権限・秘密情報を管理者に限定し、復旧操作の結果のみ安全に記録する。HTTP上に復旧エンドポイントを設けない。

## 5. 設計判断④ 認証フローとAPI

JSON対応の認証フィルターを採用する。標準フォーム認証の入力形式ではなくJSONで受け付け、認証ロジックはSpring Securityに委譲する。Controllerによる独自ログインは採用しない。

~~~mermaid
sequenceDiagram
    participant R as React
    participant F as Security Filter Chain
    participant A as AuthenticationManager / Provider
    participant D as UserDetailsService / DB
    participant S as HttpSession
    R->>F: GET /api/v1/auth/csrf
    F->>S: CSRFトークンを生成・保持
    F-->>R: 200 トークン・Cookie
    R->>F: POST /api/v1/auth/login + CSRF
    F->>F: CSRF・入力・試行制限・認証済み状態を確認
    F->>A: email/password
    A->>D: 正規化emailで検索
    D-->>A: ユーザー情報
    A->>A: PasswordEncoder.matches
    alt 認証成功
        A-->>F: Authentication
        F->>S: ID変更・旧CSRF破棄・認証情報保存・登録
        F-->>R: 200 id/email と更新Cookie
        R->>F: GET /api/v1/auth/csrf
        F-->>R: 200 新しいトークン
    else 認証失敗
        A-->>F: 認証失敗
        F-->>R: 401 または制限時429
    end
~~~

- SecurityFilterChainで対象パス・HTTPメソッドを指定する。認証フィルターは厳密に POST /api/v1/auth/login のみを処理する。JSONのContent-Type・必須項目・上限を確認する。
- AuthenticationManager / DaoAuthenticationProvider / UserDetailsService / PasswordEncoderで認証する。ユーザー不在と不一致を外部応答で区別せず、照合時間の差による列挙も抑える。
- SessionAuthenticationStrategy、SecurityContextRepository、認証成功・失敗ハンドラーを明示的に連携する。認証成功時のセッションID変更、CSRF破棄、全失効用の登録、SecurityContext保存を漏らさない。失敗時は認証状態を新規確立しない。
- PrincipalはユーザーID、メール、固定ROLE_USERを基本とし、資格情報をセッションへ持ち込まない。SecurityContextHolderとセッションへの保存・復元はSpring Securityに委ねる。
- REST APIはHTMLやログイン画面へのリダイレクトではなくJSONまたは204を返す。不要なHTTP Basic、フォームログイン画面、Remember Me、リクエストの自動保存・再送は無効にする。

### 5.1 認証API契約

すべて /api/v1 を前置する。API設計の5エンドポイントとHTTPメソッド・成功ステータスを維持する。

| メソッド・パス | 許可条件 | 入力 | 成功 |
| --- | --- | --- | --- |
| GET /auth/csrf | 未認証・認証済み | なし | 200 {token, headerName} |
| POST /auth/login | 未認証、CSRF必須 | {email, password} | 200 {id, email} |
| GET /auth/me | 認証済み | なし | 200 {id, email} |
| POST /auth/logout | 認証済み、CSRF必須 | なし | 204 |
| PUT /auth/password | 認証済み、CSRF必須 | {currentPassword, newPassword, confirmPassword} | 204 |

idは既存API契約のBIGINT / Java Long / JSON整数。レスポンスにパスワード、ハッシュ、セッションID、内部Principalを含めない。CSRF取得APIだけは用途上トークンを返す。すべての認証API応答はCache-Control: no-store。エラーは第11章の共通形式に統一する。

## 6. 設計判断⑤ セッションのライフサイクル

| 項目 | 採用値 |
| --- | --- |
| 保存先 | TomcatプロセスのHttpSession |
| Idle Timeout | 60分 |
| Absolute Timeout | ログイン成功から24時間 |
| Remember Me | 無効 |
| 再起動・再配置 | 失効。永続化・復元しない |
| 同時ログイン | PC・スマートフォン等の複数端末を許可 |
| 通常ログアウト | 当該セッションのみ無効化 |
| パスワード変更・復旧 | 当該ユーザーの全セッションを無効化 |

Idle Timeoutは server.servlet.session.timeout=60m を基本とする。セッションに紐づくリクエストで延長されるため、純粋な画面操作の無操作時間ではない。不要なポーリングで延命しない。Absolute Timeoutはログイン成功時の時刻を保持し、後続リクエストで Clock により検証する。経過24時間以上で保護された操作を拒否し、セッションを無効化する。公開CSRF取得で期限切れの認証状態が復活しないようにする。失効時の認証・CSRFの処理順と拒否コードは第11章に従う。

全セッション失効の実装案は、ユーザーIDと生存中のHttpSessionを対応づける単一プロセス内のセッション管理機構。Spring Securityのセッション登録機構・Servletのセッションイベントを活用し、生成、ID変更、破棄、タイムアウト時の追跡を同期する。SessionRegistryの expireNow だけで直ちに物理的な破棄が完了するとは仮定しない。全対象を実際に invalidate するか、失効済みIDを次のリクエストで必ず拒否する仕組みを組み合わせる。第4章の認証・更新競合も同時に解決する。具体クラスは実装前に検証する。

### 6.1 SPAの認証切れ・キャッシュ処理

- 初回表示時に /auth/me を確認し、確認中・未認証時に非公開データを表示しない。アプリ内の許可済みパスだけを復帰先にする。
- セッション失効時は非公開Queryをキャンセルし、キャッシュ・認証状態・CSRFトークンを消去する。認証世代の識別等により、遅延した旧リクエストがデータを復活させない。
- 未保存の記事フォームのみ、元のユーザーIDと編集対象・versionを関連づけてReactメモリに一時退避する。未認証画面には内容を表示しない。同一ユーザーと確認できた場合に限って再認証後に復元し、必要なら最新versionを再取得して競合を案内する。異なるユーザー、明示的ログアウト、画面の再読み込み・タブ終了では破棄する。
- パスワード入力・CSRFトークン・非公開記事をlocalStorage、sessionStorage、IndexedDB等へ保存しない。テーマ設定は画面設計の通り例外として扱う。
- 401を一律にログイン失敗として扱わず、403を一律に認証切れとしない。変更リクエストを無条件で再送しない。

## 7. 設計判断⑥ Cookie

認証用CookieのSameSiteはStrictを採用する。外部サイトとの認証連携が不要なため、LaxやNoneより厳格な設定を選ぶ。

| 属性 | 開発HTTP | 本番HTTPS |
| --- | --- | --- |
| Name | JSESSIONID | JSESSIONID |
| HttpOnly | true | true |
| Secure | false | true |
| SameSite | Strict | Strict |
| Domain | 指定なし（Host-only） | 同左 |
| Path | /api | /api |
| Max-Age / Expires | 通常発行時に指定しない | 同左 |
| Session tracking | Cookieのみ | Cookieのみ |

Cookieはブラウザが管理し、ReactはセッションIDを読まない。Pathは送信範囲であり、アクセス制御の境界にはならない。URL書き換えによるセッションIDの伝搬は禁止する。失効時のCookie削除は、同じ名前・Path・Domain条件でMax-Age=0等を返す。削除できない古いCookieが残ってもサーバー側では認証を許さない。ブラウザのセッション復元に依存せず、サーバーで期限を保証する。

## 8. 設計判断⑦ セッション固定攻撃

Spring Securityの changeSessionId() を採用する。Servletコンテナの機能を利用してログイン前後のIDを変更し、古いIDを利用できなくする。

- 未認証状態でCSRF取得によりセッションが生成されても、認証成功時はIDを更新する。
- 独自JSON認証フィルターにSessionAuthenticationStrategyを連携し、標準設定だけで自動的に動作するとは仮定しない。認証済み情報を保存する前に適切な戦略を実行する。
- ログイン前の任意属性を認可情報として使用しない。セッション登録機構はID変更を追跡する。
- ログイン前後のCookieと古いIDによるアクセスを実コンテナで検証する。

## 9. 設計判断⑧ CSRF

HttpSessionCsrfTokenRepository を採用し、既存のHttpSession内にトークンを保持する。CookieCsrfTokenRepositoryより、サーバー側で同期トークンを管理する方式を優先する。SameSite=Strictに加えてCSRFを全環境で有効にする。

1. Reactは起動時またはログインフォームの送信前に GET /api/v1/auth/csrf を実行する。未認証時も取得可能とし、必要に応じてセッションとCookieを生成する。
2. APIは Spring Security の CsrfToken を遅延生成のまま放置せず読み出し、token と headerName（X-CSRF-TOKEN）をJSONで返す。標準のXorCsrfTokenRequestAttributeHandlerによるマスク済みトークンを返してそのまま対応するヘッダーに載せる案とし、BREACH対策を維持する。生トークンへの独自照合を実装しない。
3. POST / PUT / PATCH / DELETE等の非安全メソッドでブラウザがJSESSIONIDを送信し、共通Fetchクライアントがトークンをヘッダーに付与する。ログイン・ログアウト・パスワード変更にも適用する。
4. 認証成功時はCsrfAuthenticationStrategyで旧トークンを削除し、Reactは取得APIを再度呼ぶ。ログアウトはCsrfLogoutHandler等とセッション無効化を連携し、次回ログインの前に新規トークンを取得する。
5. 失効・破棄時はReact側のトークンも消去する。複数タブでトークンが更新された場合は認証状態を再確認する。データ変更の自動再送は行わない。

トークンはメモリだけに保持し、URL・ログ・永続ストレージ・一般のレスポンスに含めない。取得APIはno-storeとし、第三者オリジンへの読み出しを許可しない。GET/HEAD/OPTIONSなどの安全メソッドで業務データを変更しない。CSRFトークン取得は業務変更ではなく、防御用状態の初期化である。

## 10. 設計判断⑨ ログイン試行制限

IPアドレスとアカウントの両単位で独立に制限し、どちらか一方でも制限に達した場合は追加の認証計算を拒否する。Caffeineのインメモリキャッシュを採用する。HttpSessionやDBには保存しない。

| 項目 | 採用値 |
| --- | --- |
| アカウント単位 | 15分以内に5回の連続失敗 |
| アカウント制限時間 | 5回目の失敗確定から15分 |
| IP単位 | 1分間に10回までのログイン試行 |
| 制限中 | 429 RATE_LIMITED、Retry-After（秒） |
| 成功時 | アカウントの失敗回数のみリセット |
| 再起動 | 試行情報をリセット |
| CAPTCHA・永久ロック | 採用しない |

具体化案：時刻付きの試行情報で移動時間窓を実現し、IP単位の10回目までは許可、11回目以降を拒否する。アカウントの5回目の認証失敗は401、制限中の次回試行から429とする。制限時間を超過したら再試行を許可し、拒否されたリクエストでアカウントの解除時刻を延長しない。両制限が有効な場合は必要な待ち時間の大きい方を返す。

- 先に安価なリクエスト検証・制限を適用し、Argon2idの高負荷計算へ無制限に進ませない。入力不正・CSRF拒否と資格情報不一致を区別する。ログインAPIの総リクエスト数・ボディサイズ・接続数の入口制限も検討する。
- 正規化emailをキーとし、存在しないメールにも同じルールと安全な応答を適用する。個人用の既存アカウントの状態が大量の未知キーで容易に追い出されないよう管理を分離する案を検証する。
- Caffeineの最大件数・有効期限・期限切れ削除を設定する。制限状態の容量超過時の処理は安全側に倒す。並行するリクエストの予約・判定・結果更新を原子的に行う。IP・アカウント・全体の認証計算同時数を制限する設計を実装前に検証する。
- IPは信頼できる入口からの情報のみ採用する。Nginx等が外部からの転送ヘッダーを除去・上書きし、バックエンドへの直接接続を禁止する。TailscaleのTLS終端・Viteプロキシも含め、信頼範囲と実際のクライアントIPをインフラ設計・結合テストで確定する。
- アカウントロックによるDoS、再起動時の情報消失、分散構成で共有できないことは既知の制約。永久ロックや一律CAPTCHAは設けない。必要に応じて段階的制限や永続化を再検討する。

## 11. 設計判断⑩ 認可・拒否条件

APIアクセス制御と所有者ベース認可を併用する。固定ROLE_USERを利用し、権限テーブルや本格的RBACは導入しない。

| 対象 | 未認証 | 認証済み |
| --- | --- | --- |
| GET /api/v1/auth/csrf | 許可 | 許可 |
| POST /api/v1/auth/login | 許可（CSRF必須） | 拒否 |
| POST /api/v1/auth/logout | 拒否 | 許可（CSRF必須） |
| GET /api/v1/auth/me | 拒否 | 許可 |
| PUT /api/v1/auth/password | 拒否 | 許可（CSRF必須） |
| API設計の14業務API | 拒否 | ROLE_USER、本人のデータに限り許可 |
| 未定義API・未許可メソッド | 拒否 | 拒否 |

authorizeHttpRequestsでパス・HTTPメソッドの許可リストを構成し、未定義はdenyAllとする。ログイン・ログアウトフィルターが認可フィルターより先に処理する場合も、上表の条件を個別に保証する。開発用Swagger等は第14章の環境条件に限定する。NginxのSPAフォールバックはAPIへ適用しない。

- Controllerは @AuthenticationPrincipal 等からユーザーIDを取得し、Serviceへ渡す。クライアントのuserId、所有者、ロール指定を信頼しない。
- Serviceは所有権を強制し、Repositoryでは記事IDとuser_idおよび未削除条件を組み合わせて検索する。例：findByIdAndUserIdAndDeletedAtIsNull（実際のJPAマッピングに合わせる）。
- 一覧、件数、検索、タグ補完、更新、削除、お気に入り、カテゴリ・タグ操作にも所有者条件を適用する。分類IDの紐づけも本人所有を検証する。DBの複合外部キーは最後の整合性防御であり認可の代替ではない。
- 他者所有・不存在・論理削除済みの個別リソースは区別せず404。検索条件に未知・他者の分類IDを指定した場合は既存API設計どおり0件とする。
- JPAやパラメータバインディングを利用し、SQL文字列に入力を連結しない。ソート項目・演算子は許可リストで選択する。

### 11.1 エラー契約

API設計のRFC 9457形式（application/problem+json）を利用し、type、title、status、detail、instance、code、必要時errorsを返す。認証フィルターでも共通レスポンス生成を利用する。API設計のエラーコードは維持する。

| ステータス | code | 条件 |
| --- | --- | --- |
| 400 | VALIDATION_ERROR / INVALID_REQUEST | 入力不正・JSON不正・確認欄不一致等 |
| 400 | VALIDATION_ERROR | 現在パスワード不一致（レビュー案。入力項目のエラーとして扱う） |
| 401 | AUTHENTICATION_REQUIRED | 未認証・セッション失効の保護対象API |
| 401 | INVALID_CREDENTIALS | ログイン情報不一致。存在の有無を開示しない |
| 403 | ACCESS_DENIED | 権限不足、認証済みでのログイン等 |
| 403 | CSRF_INVALID | CSRF未送信・不一致・期限切れトークン |
| 404 | ARTICLE_NOT_FOUND 等 | 不存在・他者所有・論理削除済み |
| 409 | USER_VERSION_CONFLICT | パスワード変更の同時更新競合 |
| 415 | UNSUPPORTED_MEDIA_TYPE | JSON以外等の未対応メディア |
| 429 | RATE_LIMITED | 試行制限中 |
| 500 | INTERNAL_SERVER_ERROR | 予期しない障害 |

~~~json
{
  "type": "urn:stacknote:problem:csrf-invalid",
  "title": "CSRF Validation Failed",
  "status": 403,
  "detail": "認証状態を確認してから再試行してください。",
  "instance": "/api/v1/articles",
  "code": "CSRF_INVALID"
}
~~~

AuthenticationEntryPoint、AccessDeniedHandler、認証失敗ハンドラー、RestControllerAdviceで同じ契約を返す。Authorizationより先にCSRF検証が行われる場合は、未認証の変更リクエストが403となることがある。403 CSRF_INVALID を受けたReactは /auth/me を確認し、401なら失効処理、200ならトークン再取得と利用者への再操作案内を行う。401の認証チャレンジはRFC 9110に従い、実際に利用するセッション方式に対応したアプリ内向けの WWW-Authenticate: StackNoteSession realm="StackNote" をレビュー案とする（独自方式、標準化された認証スキームではない）。Basic/Bearerを広告しない。HTTP標準との整合性は実装前に検証する。

ログに資格情報、CSRF値、Cookie値、リクエストボディ、機密記事、SQLパラメータ、内部例外の詳細を無条件で出力しない。認証失敗・制限・復旧の結果と必要な調査用情報だけを安全に記録する。

## 12. 設計判断⑪ Markdown・XSS

react-markdown + remark-gfm、GFMを採用する。生HTMLを禁止し、バックエンドでHTMLへ変換せずMarkdown原文を保存する。技術記事中のHTMLサンプルコードは保持する。

- 共通MarkdownRendererを記事詳細・プレビューで使用する。skipHtmlを利用し、rehype-raw、dangerouslySetInnerHTML、任意スクリプト・iframe・イベント属性の実行を認めない。
- URL許可リストを適用する。HTTP/HTTPSのリンクを許可する。javascript:、data:、その他未許可スキーム、難読化されたURLを拒否する。相対リンクの扱いは安全なアプリ内パスのみに限定する案。新しいタブを用いる場合は rel="noopener noreferrer" を設定する。リンク先への自動通信を行わない。
- MVPでは外部画像の自動読み込みを禁止する。画像表示の追加時は同一オリジンの許可された画像経路に限定する案とし、現時点ではMarkdown画像を実際のimgにせず代替テキストとして扱う。SVG等の埋め込みや外部リソースを許可しない。
- 一覧のexcerpt、タグ名、記事タイトル、エラーメッセージはテキストとして描画する。バックエンドは入力長・形式を検証するが、原文からHTML風文字列を一律削除しない。
- rehype-highlight等を将来追加する場合も、プラグインとカスタムコンポーネントの安全性を検証する。正規表現のみの独自サニタイズは使用しない。

HttpOnlyはセッションCookieの直接読み取りを防ぐが、同一オリジンで実行された悪意あるコードによる認証済みAPI操作を防げない。CSRFトークンもXSS対策の代替ではない。CSPを補助防御として併用する。

## 13. 設計判断⑫ HTTPセキュリティヘッダー

NginxとSpring Securityの責務分離を採用する。NginxでReactのHTMLを含むブラウザ向けヘッダーを管理し、Spring Securityで認証・非公開API固有のキャッシュ制御を担う。

| ヘッダー | 本番設定案 | 管理主体 |
| --- | --- | --- |
| Content-Security-Policy | 同一オリジン中心、下記 | Nginx |
| Strict-Transport-Security | HTTPSのみ、安定後max-age=31536000を目標 | Nginx |
| X-Frame-Options | DENY | Nginx |
| X-Content-Type-Options | nosniff | Nginx |
| Referrer-Policy | no-referrer | Nginx |
| Permissions-Policy | camera=(), microphone=(), geolocation=() | Nginx |
| Cache-Control | 認証・非公開APIはno-store | Spring Security |

CSP初期案（読みやすさのため改行、実際は一つのヘッダー）：

~~~text
default-src 'self';
script-src 'self';
style-src 'self';
img-src 'self';
font-src 'self';
connect-src 'self';
object-src 'none';
frame-src 'none';
frame-ancestors 'none';
base-uri 'none';
form-action 'self';
~~~

本番ビルドでCSP Report-Onlyから動作検証し、shadcn/uiのインラインスタイルなどの互換性を確認する。安易にscript-srcへ unsafe-inline / unsafe-eval を追加しない。検証後の強制適用をリリース条件とする。必要なスタイル等の例外は最小限にし、レビューする。

HSTSはHTTPSが安定してから短いmax-ageで開始し、保持期間を延ばす。初期はincludeSubDomains・preloadを指定しない。TLS終端がNginx以外の場合は実際のHTTPS入口での付与責務をインフラ設計で確定する。HSTSだけでは初回HTTPアクセスを保護できないため、正規HTTPS URLを利用しHTTP入口を公開しないか安全にリダイレクトする。

Spring Securityの既定ヘッダーとの重複を調整する。Nginxは共通ヘッダーをエラー応答にも付与し、SPA・静的ファイル・APIの各locationでヘッダー継承漏れを検証する。APIのno-storeは上書きしない。ハッシュ付き静的資産はキャッシュ可能とし、HTMLは再検証を基本案とする。Nginx生成のAPIエラーも機密情報を含めずキャッシュさせない。

## 14. 設計判断⑬ 環境別設定・Fail Secure

Spring Profiles + 環境変数 + 起動時の設定検証を採用する。認証、認可、CSRF等を開発時にも無効化しない。

| 項目 | dev | test | prod |
| --- | --- | --- | --- |
| ブラウザ側入口 | Vite / localhost HTTP可 | テスト用 | Nginx経由HTTPS必須 |
| Secure Cookie | HTTP時のみfalse | HTTPS検証ではtrue | true |
| HttpOnly / SameSite | true / Strict | 同左 | 同左 |
| セッション・CSRF・試行制限・認可 | 有効 | 有効 | 有効 |
| HSTS | 無効 | テスト条件に応じ確認 | 有効 |
| CSP | HMR等に必要な限定設定 | 本番相当の検証を含む | 厳格設定 |
| CORS | 原則不要 | 原則不要 | 不要 |
| DB・秘密情報 | 開発専用 | テスト専用 | 本番専用 |
| ログ | 必要箇所のみDEBUG可 | 安全な範囲 | INFOを基本 |
| Swagger / OpenAPI | ローカルのみ有効 | 契約検証ジョブのみ | 無効 |

本番・開発とも /api の同一オリジンプロキシを利用する。別オリジンが将来必要となる場合のみ明示したOrigin・メソッド・ヘッダー・credentials設定で制限し、ワイルドカードを許可しない。開発HTTPはlocalhost等の信頼できる環境限定とし、LANに無制限公開しない。Swaggerの操作も認証・CSRFを迂回しない。DB、バックエンド内部ポート、管理ポートは外部へ直接公開しない。Tailscale Funnel等による一般公開をMVPで行わない。

共通設定例（プロパティ名・バージョンは実装時に検証）：

~~~yaml
server:
  servlet:
    session:
      timeout: 60m
      tracking-modes: cookie
      cookie:
        name: JSESSIONID
        http-only: true
        secure: true
        same-site: strict
        path: /api
stacknote:
  security:
    session:
      absolute-timeout: 24h
~~~

absolute-timeoutは独自設定。application-dev.ymlだけでHTTP用secure=falseを明示する。application-prod.ymlは安全設定を維持する。test用の短縮タイムアウト等は専用テストに限定する。

- SPRING_PROFILES_ACTIVEの明示を要求し、dev/test/prodを混在させない。許可されていないプロファイル、不足したDB認証情報、prodのSecure=false、初期化有効時の不正入力、CSRF無効化などは起動またはリリースを拒否する。
- @ConfigurationPropertiesの検証等を活用し、実際のSecurityFilterChainが有効であることは結合テストでも保証する。Spring Security内部設定の検証方法は実装前に確認する。アプリ起動検証だけで外部Nginx・TLS設定の正しさを保証するとはしない。
- 秘密情報はGitに保存しない。開発ガイドの.env除外・ダミー値のみの.env.example・環境変数・GitHub Actions Secrets方針に従う。本番の秘密情報は最小権限のファイル/秘密情報管理方法を検討する。コンテナの環境変数やDocker管理権限からの閲覧に注意する。
- 本番HTTPS、プロキシの信頼境界、DBバックアップの保護、OS・依存ライブラリ・コンテナ更新、監視と復旧は後続インフラ・運用設計で具体化する。

## 15. 設計判断⑭ セキュリティテスト・CI

多層テストとCIによる自動検証を採用する。DAST（OWASP ZAP等）は初期必須とせず、後続で検討する。単体テストはJUnit/Mockito/Vitest、結合テストはMockMvcとTestcontainers（PostgreSQL）、実ブラウザはPlaywrightを基本とする。実Tomcat・Nginxの挙動はMockMvcのみで保証できないため実環境相当のテストも実施する。

| ID | 検証項目 | 主な手段 |
| --- | --- | --- |
| ST01 | 初期化無効、設定不足、初回成功、既存ユーザーの上書き防止、同時作成 | Testcontainers・起動テスト |
| ST02 | 平文非保存、Argon2id識別子、Salt、照合、長さ境界、ハッシュ格納長 | JUnit・DB結合 |
| ST03 | 正常ログイン、誤資格情報、未知メールの共通応答、不正JSON・Content-Type、認証済みログイン拒否 | MockMvc実フィルター |
| ST04 | 未認証API拒否、固定ROLE_USER、未定義パス・メソッド拒否 | MockMvc |
| ST05 | 通常ログアウト、Cookie削除、旧ID拒否、別端末は維持 | 実Tomcat・E2E |
| ST06 | Idle 60分、Absolute 24時間の境界、再起動時の失効 | Clock利用単体・実Tomcat（短縮設定） |
| ST07 | ログイン前後でID変更、変更前のIDを再使用不可 | 実Tomcat・実ブラウザ |
| ST08 | Cookieの属性、URLセッションID禁止、HTTPS送信、削除Path一致 | 実Tomcat・Nginx・Playwright |
| ST09 | CSRFなし/不正/正常、ログイン・ログアウト・変更も保護 | MockMvc実フィルター・E2E |
| ST10 | CSRFの取得、認証後の旧トークン拒否、新トークン成功、no-store、失効時403/401の判別 | 実セッション・E2E |
| ST11 | アカウント/IP別の境界、429とRetry-After、成功リセット、解除、未知キー | JUnit・偽時刻・MockMvc |
| ST12 | 並行認証、キャッシュ容量超過、転送ヘッダー偽装の拒否 | 並行テスト・実プロキシ |
| ST13 | 現在パスワード不一致、確認欄不一致、正常変更、409競合 | JUnit・Testcontainers |
| ST14 | 変更後全端末失効、ロールバック、古い資格情報での並行ログイン拒否 | DB・実セッション並行テスト |
| ST15 | CLI復旧、入力秘匿、通常HTTP非公開、再起動前の全セッション失効 | CLI・実環境 |
| ST16 | 他ユーザーの記事・カテゴリ・タグの参照/変更/削除・紐づけ拒否、一覧/件数のスコープ、論理削除 | Testcontainers・MockMvc（別ユーザーのfixture） |
| ST17 | SQLインジェクション防止、未許可ソート拒否、複合FK | DB結合 |
| ST18 | script、生HTML、イベント属性、危険URL、外部画像を無効化、コードブロック原文保持 | Vitest・React Testing Library・Playwright |
| ST19 | CSP強制適用、HSTS、frame-ancestors、X-Frame-Options、nosniff、no-store、エラー応答ヘッダー | 本番相当Nginx・Playwright |
| ST20 | prod誤設定・プロファイル不備の拒否、Swagger非公開、内部ポート非公開、HTTPS | 起動・インフラ検証 |
| ST21 | 認証切れ後のキャッシュ破棄、遅延レスポンス、同一ユーザー再ログインでのみフォーム復元、明示ログアウトで破棄 | Vitest・Playwright |
| ST22 | ログ・エラー・URL・ストレージ・Gitに認証情報や非公開データが漏えいしない | ログ検証・E2E・レビュー |
| ST23 | 依存関係・コンテナの脆弱性検査、検査結果の確認 | Dependabot・Trivy等 |

時間依存処理はClock、CaffeineのTicker等のテスト用時刻源を使い、長時間待機を避ける。@WithMockUserは認可の一部に利用できるが、独自認証フィルター、Principal、セッション管理、CSRF更新を実際に通したテストも用意する。

CIでは単体・API/DB結合・主要E2E・脆弱性検査を段階的に組み込む。失敗時はmainへマージしない。具体的なCI実行条件・ツール版・重大度による拒否基準はテスト戦略・CI/CD設計で決定する。現行Repository checksとアプリのセキュリティテスト基盤を区別する。

## 16. 関連設計との整合性・レビュー事項

| 既存資料 | 整合性 |
| --- | --- |
| requirements.md | F001/F029、SEC001–015、TBD005の具体化。1ユーザー、非公開、HTTPS、開発・本番分離を維持 |
| architecture.md | 同一オリジン、Tomcat HttpSession、相対Fetch、キャッシュ消去、3層構成を維持 |
| screen-design.md | ログイン・設定・再認証・共通MarkdownRenderer・未保存フォーム保持・401/403の区別を具体化 |
| database-design.md | users.email VARCHAR(254)、password_hash VARCHAR(255)、@Version、user_id、複合FK、論理削除を維持。追加テーブルなし |
| api-design.md | /api/v1、認証5API・成功ステータス、14業務API、Problem Details・既存codeを維持。認証レスポンスやCSRF取得契約を具体化 |
| development-guide.md | GitHub Flow、秘密情報管理、環境分離、CIを維持 |

既存文書中の「#8で確定」「暫定」は本書を参照する前提の記述であり、このPRでは本書のみを追加する。本書のレビュー後、必要に応じて既存文書の暫定表記・相互参照を同期する。設計相談の例示 /api/auth/* は既存APIの /api/v1/auth/* に修正した。

### 16.1 合意済み設計判断一覧

| No. | 判断 | 採用 |
| --- | --- | --- |
| 1 | 初期アカウント | B: ApplicationRunnerによる初期化 |
| 2 | ハッシュ | B: Argon2id + DelegatingPasswordEncoder |
| 3 | 復旧 | C: 管理者専用CLI、変更・復旧後に全失効 |
| 4 | 認証 | B: JSON対応認証フィルター |
| 5 | 期限 | B: Idle 60分 / Absolute 24時間 |
| 6 | Cookie | A: SameSite Strict |
| 7 | 固定攻撃 | A: changeSessionId |
| 8 | CSRF | A: HttpSessionCsrfTokenRepository |
| 9 | 試行制限 | C: IP + アカウント、Caffeine |
| 10 | 認可 | B: API認証 + 所有者ベース |
| 11 | XSS | A: react-markdown + 生HTML禁止 |
| 12 | ヘッダー | C: NginxとSpring Securityの責務分離 |
| 13 | 環境 | C: Profiles + 環境変数 + 起動検証 |
| 14 | テスト | B: 多層テスト + CI |

### 16.2 未承認の具体化案・実装前検証

| 項目 | 状態・担当工程 |
| --- | --- |
| メール正規化、パスワード15〜128文字、弱いパスワードの拒否、初期ユーザーなし時の起動拒否 | 本PRレビューで確認 |
| ログイン成功DTO、CSRF JSONフィールド、現在パスワード不一致400、401独自チャレンジ | 既存APIを壊さない具体化案。本PRレビュー・実装前検証 |
| 5回目401/次回429、移動時間窓、IPキーの扱い・容量上限・同時数 | 閾値は合意済み、境界の補足と具体設定はレビュー・実装前検証 |
| Argon2idパラメータ、Encoder識別子、依存版、ハッシュ長 | 環境構築・性能測定 |
| 全セッション失効の具体クラス、ログイン/変更競合、Clock・フィルター順序、CSRFマスク形式 | 実装前の小規模検証・結合テスト |
| 画像の代替表示、相対リンク、CSP例外、HSTS期間 | レビュー・フロント/インフラ実装前検証 |
| TLS終端、信頼するプロキシ、ネットワーク公開範囲、バックアップ・管理者権限 | インフラ・運用設計 |
| CI実行条件、脆弱性重大度基準、テストツール版、DAST | テスト戦略・CI/CD設計 |

### 16.3 要件トレーサビリティ

| 要件 | 対応章 | 検証 |
| --- | --- | --- |
| F001 | 2、5〜9 | ST01、ST03〜ST10 |
| F029 | 3、4 | ST02、ST13〜ST15 |
| SEC001 | 3 | ST02 |
| SEC002 | 5、11 | ST03、ST04 |
| SEC003 | 11 | ST16 |
| SEC004 | 4、6 | ST05、ST06、ST14 |
| SEC005 | 10 | ST11、ST12 |
| SEC006 | 12、13 | ST18、ST19 |
| SEC007 | 9、11 | ST09、ST10 |
| SEC008 | 11 | ST17 |
| SEC009 / NFR025 | 13、14 | ST19、ST20 |
| SEC010 / NFR022 | 3、4、11、14 | ST22 |
| SEC011 | 7 | ST08 |
| SEC012 | 8 | ST07 |
| SEC013 | 14 | ST20 |
| SEC014 | 15 | ST23 |
| SEC015 | 14 | ST20 |
| NFR018 / NFR019 | 15 | ST01〜ST23 |
| NFR021 | 14 | ST20 |
| TBD005 | 2〜11 | ST01〜ST17 |

## 17. 参考資料

- [Spring Security: Password Storage](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)
- [Spring Security: Session Management](https://docs.spring.io/spring-security/reference/servlet/authentication/session-management.html)
- [Spring Security: CSRF](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)
- [Spring Security: Security HTTP Response Headers](https://docs.spring.io/spring-security/reference/servlet/exploits/headers.html)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [OWASP IDOR Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html)
- [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [RFC 9110 HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html)
- [RFC 9457 Problem Details](https://www.rfc-editor.org/rfc/rfc9457.html)

採用バージョン固有のAPI・設定は実装前にそのバージョンの公式資料で確認する。

## 18. 改訂履歴

| バージョン | 日付 | 内容 |
| --- | --- | --- |
| v0.1-draft | 2026-12-03 | Issue #8の14項目の合意、既存設計との整合、拒否条件・検証計画を記録 |
