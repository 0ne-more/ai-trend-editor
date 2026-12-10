# AI Trend Editor

AI 뉴스를 채팅으로 받아 보는 모바일 우선 웹서비스입니다. 앱 설치나 API 키 입력 없이 브라우저에서 질문하면, 빌더에 배포한 에이전트가 브리핑을 작성하고 웹은 이를 개요 + 이슈별 말풍선으로 차례로 보여 줍니다.

- 구현 기준: `AI-Trend-Editor_채팅웹_구현기획서_v0.3`, `카카오톡 채팅방의 디자인` 분석 문서
- 스택: Next.js 16 (App Router) · TypeScript · Vitest · zod

## 빠르게 실행하기

```bash
npm install
cp .env.example .env.local   # 그다음 .env.local에 AGENT_API_KEY 입력
npm run dev                  # http://localhost:3000
```

키 없이 화면만 확인하려면 목업 모드를 쓰세요. 기획서 4.3절 예시 브리핑을 돌려줍니다.

```bash
npm run dev:mock             # http://localhost:3100
```

## 환경변수

| 이름 | 필수 | 설명 |
|---|---|---|
| `AGENT_API_KEY` | ✅ | 빌더 운영 엔드포인트의 `x-api-key`. 서버에서만 읽습니다. |
| `AGENT_API_URL` | | 운영 엔드포인트 주소. 비우면 기본 주소를 씁니다. |
| `AGENT_MOCK` | | `1`이면 실제 호출 없이 예시 브리핑을 반환합니다. |
| `AGENT_MOCK_DELAY_MS` | | 목업 응답 지연(ms). 기본 1500. |

### API 키를 GitHub에 올리지 않는 방법

1. 키는 **`.env.local`에만** 넣습니다. `.gitignore`의 `.env*` 규칙 때문에 커밋되지 않습니다. 예시 파일인 `.env.example`만 커밋됩니다.
2. 커밋 전에 아래 명령으로 무시되고 있는지 확인할 수 있습니다.
   ```bash
   git check-ignore -v .env.local   # .gitignore 규칙이 출력되면 안전
   git status                       # .env.local이 목록에 없어야 함
   ```
3. 코드에 키를 직접 쓰지 않습니다. 서버 코드(`src/lib/server/env.ts`)만 `process.env.AGENT_API_KEY`를 읽고, 브라우저 번들·API 응답·로그에는 키를 담지 않습니다. `NEXT_PUBLIC_` 접두사를 붙이면 브라우저에 노출되므로 절대 붙이지 마세요.
4. 배포(Vercel)할 때는 파일 대신 **Project → Settings → Environment Variables**에 `AGENT_API_KEY`를 등록합니다.
5. 실수로 키를 커밋했다면 빌더에서 **키를 즉시 재발급(폐기)** 하세요. git 기록에서 지우는 것만으로는 안전하지 않습니다.

## 구조

```text
src/
├── app/
│   ├── api/chat/route.ts      # 서버 프록시(검증·요청 제한·중복 실행 방지·시간 초과 구분)
│   ├── layout.tsx, page.tsx, globals.css(디자인 토큰)
├── components/chat/           # 헤더·말풍선·대기 표시·추천 패널·입력창
├── hooks/                     # 대화 제어, 자동 스크롤, 스크롤 날짜 칩, 키보드 감지
└── lib/
    ├── briefing/              # 브리핑 분할(--- / "01. [분류]" 기준)
    ├── chat/                  # 상태 리듀서, 날짜 칩 타임라인, /api/chat 호출
    ├── server/                # 빌더 호출, 응답 텍스트 추출, 요청 검증
    ├── text/                  # 줄 위계 분류, 링크(HTTP(S)만) 토큰화
    └── time/                  # KST 날짜·시각 포맷
```

## 동작 요약

- 추천 질문 2개는 누르면 즉시 전송됩니다(입력 중이던 초안은 보존). 직접 질문은 데스크톱 Enter, 모바일 전송 버튼으로 보냅니다. 한글 조합 중 Enter는 무시합니다.
- 응답 한 건을 개요 → 이슈 순으로 나눠 450ms 간격으로 붙입니다. 시각은 묶음의 마지막 말풍선 옆에 한 번만 표시합니다. 동작 줄이기 설정에서는 지연 없이 표시합니다.
- 이슈의 `출처: 이름`은 응답에 실제 HTTP(S) 원문 주소가 있을 때만 파란 밑줄 링크로 바뀌고 새 창에서 열립니다(`출처: [이름](URL)`, `출처: 이름 (URL)`, 같은 말풍선 안의 URL 모두 지원). `cloud.google.com+1` 같은 평문 도메인으로는 주소를 추측하지 않습니다. 항상 링크가 되게 하려면 빌더 에이전트 프롬프트에 아래 형식을 지정하세요. 출처가 여러 개면 쉼표로 이어 씁니다.
  ```text
  게시일: YYYY-MM-DD | 출처: [출처명(작성자)](원문 URL), [출처명(작성자)](원문 URL)
  예) 출처: [Google Blog(Sundar Pichai)](https://blog.google/...), [Google Cloud Blog(Thomas Kurian)](https://cloud.google.com/blog/...)
  ```
- 날짜 칩은 첫 메시지 앞과 KST 날짜가 바뀔 때만 생깁니다(대기 표시는 날짜를 만들지 않음).
- 30초 이상 걸리면 지연 안내를, 실패하면 '다시 시도'를 보여 줍니다. 재시도는 같은 질문에 연결되며 말풍선을 복제하지 않습니다.
- 서버는 같은 요청 식별자의 연속 요청을 한 번만 실행하고, IP당 분당 20회로 제한합니다. 함수 실행 시간은 최대 300초입니다(Vercel 기준).

## 검증

```bash
npm test            # 단위·통합 테스트
npm run coverage    # 커버리지
npm run typecheck
npm run lint
npm run build
```
