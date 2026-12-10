import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // 개발 모드 표시가 입력창 ＋ 버튼을 가리므로 끈다.
  devIndicators: false,
  // 상위 폴더의 다른 lockfile을 프로젝트 루트로 오인하지 않도록 고정한다.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
