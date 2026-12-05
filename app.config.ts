import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  if (process.env.EAS_BUILD_PROFILE !== "e2e-test") return config as ExpoConfig;
  const appId = process.env.NATIVE_TEST_APP_ID;
  if (!appId || !/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/.test(appId))
    throw new Error("Configure NATIVE_TEST_APP_ID no EAS antes de gerar o build de testes.");
  return { ...config, name: config.name!, slug: config.slug!,
    android: { ...config.android, package: appId },
    ios: { ...config.ios, bundleIdentifier: appId },
  };
};
