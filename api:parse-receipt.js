// Vercel 서버리스 함수: 브라우저에서 API 키를 직접 노출하지 않기 위해
// Claude API 요청을 서버에서 대신 보내고 결과만 그대로 돌려준다.
// 배포 후 Vercel 프로젝트 설정 > Environment Variables 에서
// ANTHROPIC_API_KEY 값을 반드시 등록해야 동작한다.

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: { message: "Method not allowed" } });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error: {
        message:
          "서버에 ANTHROPIC_API_KEY가 설정되어 있지 않아요. Vercel 프로젝트 설정 > Environment Variables 에서 등록해주세요.",
      },
    });
    return;
  }

  try {
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(req.body),
    });

    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (err) {
    res.status(500).json({ error: { message: err.message || "프록시 요청 중 오류가 발생했어요." } });
  }
}
