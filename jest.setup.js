import { jest as jestGlobals } from "@jest/globals";

global.IS_REACT_ACT_ENVIRONMENT = true;

jestGlobals.mock("@expo/vector-icons/Ionicons", () => ({
  __esModule: true, default: () => null,
}));
jestGlobals.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: jestGlobals.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock"
  ),
}));
jestGlobals.mock("expo-clipboard", () => ({
  setStringAsync: jestGlobals.fn().mockResolvedValue(undefined),
}));

jestGlobals.mock("react-native/Libraries/Modal/Modal", () => {
  const React = jestGlobals.requireActual("react");
  const PropTypes = jestGlobals.requireActual("prop-types");
  const View =
    jestGlobals.requireActual("react-native/Libraries/Components/View/View")
      .default;

  function MockModal({ children, visible }) {
    return visible ? React.createElement(View, null, children) : null;
  }

  MockModal.displayName = "MockModal";
  MockModal.propTypes = {
    children: PropTypes.node,
    visible: PropTypes.bool,
  };

  return { __esModule: true, default: MockModal };
});
