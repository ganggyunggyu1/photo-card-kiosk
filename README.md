# 포토카드 키오스크

태블릿 카메라에 쿠폰 바코드를 비추면 옆의 배출기에서 포토카드가 나와요. 의뢰를 받아 만든 서비스예요.

## 화면

| 배출 중 | 배출 완료 | 배출 실패 |
|---|---|---|
| ![포토카드를 꺼내는 화면](shots/1-dispensing.png) | ![포토카드가 나온 화면](shots/2-success.png) | ![카드가 나오지 않았다고 알리는 화면](shots/3-failed.png) |

## 할 수 있는 일

- 카메라가 바코드를 읽으면 서버가 쿠폰을 확인하고, 처음 쓰는 쿠폰일 때만 카드를 내보내요.
- 같은 쿠폰이 동시에 두 번 들어와도 한 번만 통과해요.
- 이미 쓴 쿠폰, 등록되지 않은 쿠폰, 확인할 수 없는 상태, 배출 실패를 서로 다른 화면으로 알려요.
- 배출기가 연결되지 않으면 카메라를 멈추고 점검 안내를 띄워요. 그래서 카드를 못 주는 상태에서 쿠폰이 먼저 사용 처리되는 일을 막아요.
- 블루투스가 끊기면 1초 간격으로 세 번까지 다시 연결해요.

## 무엇으로 만들었고 왜 골랐나

| 쓴 것 | 고른 이유 |
|---|---|
| Next.js, React, TypeScript | 태블릿 화면과 쿠폰 확인 API를 한 프로젝트에 담아요. |
| MongoDB (Mongoose) | `findOneAndUpdate` 한 번으로 안 쓴 쿠폰을 찾으면서 바로 사용 처리해요. |
| Web Bluetooth | 태블릿의 Chrome이 보드에 직접 명령을 보내요. 따로 설치할 앱이 없어요. |
| ESP32 (Arduino) | 블루투스를 받고 릴레이를 켜는 일을 보드 하나로 해요. |
| BarcodeDetector | 브라우저에 있는 바코드 인식 기능이라 인식 라이브러리를 덜어냈어요. |
| TanStack Query | 확인 요청은 자동으로 다시 보내지 않아요. 응답을 못 받아도 쿠폰은 이미 처리됐을 수 있거든요. |

## 돌아가는 순서

```mermaid
sequenceDiagram
    actor 손님
    participant 태블릿
    participant 서버
    participant DB as MongoDB
    participant 보드 as ESP32 (아두이노)
    participant 배출기

    태블릿->>보드: 블루투스 연결 (관리자)
    손님->>태블릿: 쿠폰 바코드 비추기
    태블릿->>서버: 바코드 번호 전송
    서버->>DB: 안 쓴 쿠폰이면 사용 처리
    DB-->>서버: 결과
    alt 사용 가능
        서버-->>태블릿: VALID_AND_REDEEMED
        태블릿->>보드: DISPENSE
        alt 보드가 받아서 작동
            보드->>배출기: 릴레이 0.3초 켜기
            배출기-->>손님: 포토카드
            보드-->>태블릿: OK
            태블릿-->>손님: 카드를 가져가세요
        else 연결 끊김 또는 OK 아님
            태블릿-->>손님: 직원에게 화면을 보여 주세요
        end
    else 이미 사용했거나 없는 쿠폰
        서버-->>태블릿: ALREADY_USED / INVALID
        태블릿-->>손님: 안내 화면
    end
```

`OK`는 보드가 릴레이를 켰다는 응답이에요. 보드는 2초 안에 다시 온 명령에는 `COOLDOWN`을 돌려주고 릴레이를 켜지 않아요.

## 설치한 모습

태블릿과 ESP32 보드, 릴레이, 카드 배출기를 함께 써요. 태블릿의 Chrome에서 관리자 모드로 들어가 `PhotoCard-Demo` 배출기를 블루투스로 연결하면 준비가 끝나요. 보드의 GPIO 4가 릴레이를 켜고, 릴레이가 배출기를 움직여요.

기기마다 정한 키가 맞는 요청만 쿠폰을 확인할 수 있어요. 이 키는 화면 코드에 넣지 않고 기기 쪽 프록시에서 붙여요.

## 켜는 법

Node.js 20 이상과 MongoDB가 필요해요.

```sh
npm install
cp .env.example .env.local
npm run dev
```

- 보드와 쿠폰이 없어도 [localhost:3000/demo](http://localhost:3000/demo)에서 배출 과정을 볼 수 있어요.
- 쿠폰은 MongoDB의 `coupons` 컬렉션에 넣어요. 예: `db.coupons.insertOne({ no: 1, couponNumber: "TEST0001", isUsed: false })`
- 처음에는 `KIOSK_DEVICE_KEY`를 비워 두세요. 채우면 `x-kiosk-key` 헤더의 값이 같은 요청만 받아요. 화면은 이 헤더를 보내지 않으니, 태블릿과 서버 사이에 헤더를 붙여 주는 프록시를 먼저 둬야 해요. 프록시는 이 저장소에 없어요.
- 보드에는 `esp32` 폴더에서 `pio run -t upload`로 프로그램을 올려요. GPIO 4에 릴레이를 이어요.
- 블루투스 번호는 보드와 화면에 같은 값을 새로 만들어 넣어요. `uuidgen`으로 두 개를 만들어 `esp32/src/main.cpp`와 `src/features/esp-connection/hooks/useESP32.ts`의 UUID를 바꿔요.
- 태블릿에서 카메라와 블루투스를 쓰려면 HTTPS가 필요해요. `npm run dev:https`로 켜고, `.env.local`의 `DEV_ORIGINS`에 태블릿이 여는 주소의 호스트를 적어요.

## 시험

```sh
npm test
npm run typecheck
```

자동 시험 4건으로 아래를 확인해요.

- 연결 전에는 쿠폰을 확인하지 않고, 도중에 끊기면 배출 실패를 알려요.
- 유효한 쿠폰에만 배출 명령을 한 번 보내요.
- 손에 들고 있는 쿠폰은 치울 때까지 다시 읽지 않아요.
- 기기 인증은 데이터베이스 연결보다 먼저 해요.
