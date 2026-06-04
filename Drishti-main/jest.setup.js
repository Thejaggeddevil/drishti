jest.mock('react-native-sqlite-storage', () => ({
  openDatabase: jest.fn(() => ({
    executeSql: jest.fn(() => Promise.resolve([{ rows: { length: 1, item: () => ({ count: 1 }) } }])),
  })),
  enablePromise: jest.fn(),
}));

jest.mock('react-native-aes-crypto', () => ({
  pbkdf2: jest.fn(() => Promise.resolve('mock_pbkdf2_key')),
  encrypt: jest.fn(() => Promise.resolve('mock_cipher')),
  decrypt: jest.fn(() => Promise.resolve('mock_plaintext')),
  randomKey: jest.fn(() => Promise.resolve('mock_iv')),
  sha256: jest.fn(() => Promise.resolve('mock_hash')),
}));

jest.mock('react-native-geolocation-service', () => ({
  getCurrentPosition: jest.fn(),
  requestAuthorization: jest.fn(),
}));

jest.mock('react-native-vision-camera', () => ({
  Camera: () => null,
  useCameraDevice: jest.fn(),
  useCameraPermission: jest.fn(() => ({ hasPermission: true, requestPermission: jest.fn() })),
}));

// Mock react-native-gesture-handler
jest.mock('react-native-gesture-handler', () => {
  return {
    GestureHandlerRootView: ({ children }) => children,
    Swipeable: () => null,
    DrawerLayout: () => null,
    State: {},
    PanGestureHandler: () => null,
    BaseButton: () => null,
    RectButton: () => null,
    BorderlessButton: () => null,
    GestureDetector: ({ children }) => children,
    Gesture: {
      Pan: () => ({
        onStart: () => {},
        onUpdate: () => {},
        onEnd: () => {},
      }),
    },
  };
});

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');
  Reanimated.default.call = () => {};
  return Reanimated;
});

// Mock react-native-safe-area-context
jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 390, height: 844 };
  const SafeAreaInsetsContext = React.createContext(inset);
  const SafeAreaFrameContext = React.createContext(frame);
  return {
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: ({ children }) => children,
    useSafeAreaInsets: () => inset,
    useSafeAreaFrame: () => frame,
    SafeAreaConsumer: ({ children }) => children(inset),
    SafeAreaInsetsContext,
    SafeAreaFrameContext,
  };
});

// Mock react-native-screens
jest.mock('react-native-screens', () => {
  const React = require('react');
  return {
    enableScreens: jest.fn(),
    ScreenContainer: ({ children }) => React.createElement('View', null, children),
    Screen: ({ children }) => React.createElement('View', null, children),
    NativeScreen: ({ children }) => React.createElement('View', null, children),
    NativeScreenContainer: ({ children }) => React.createElement('View', null, children),
    ScreenStack: ({ children }) => React.createElement('View', null, children),
    ScreenStackHeaderConfig: () => null,
    ScreenStackHeaderSubview: () => null,
    SearchBar: () => null,
  };
});

// Mock react-native-vector-icons
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');
jest.mock('react-native-vector-icons/FontAwesome', () => 'Icon');

// Mock react-native-svg
jest.mock('react-native-svg', () => {
  const React = require('react');
  const mockComponent = (name) => {
    return ({ children, ...props }) => React.createElement(name, props, children);
  };
  const SvgMock = mockComponent('Svg');
  return {
    __esModule: true,
    default: SvgMock,
    Svg: SvgMock,
    Path: mockComponent('Path'),
    Circle: mockComponent('Circle'),
    Rect: mockComponent('Rect'),
    G: mockComponent('G'),
    Text: mockComponent('Text'),
    Line: mockComponent('Line'),
    Polygon: mockComponent('Polygon'),
    Defs: mockComponent('Defs'),
    LinearGradient: mockComponent('LinearGradient'),
    Stop: mockComponent('Stop'),
  };
});

// Mock @react-navigation/native to avoid container wrapping issues
jest.mock('@react-navigation/native', () => {
  return {
    NavigationContainer: ({ children }) => children,
  };
});

// Mock @react-navigation/stack to render the initial screen without transition/animation issues
jest.mock('@react-navigation/stack', () => {
  const React = require('react');
  return {
    createStackNavigator: () => {
      return {
        Navigator: ({ children, initialRouteName }) => {
          const screens = React.Children.toArray(children);
          const activeScreen = screens.find(
            child => child.props.name === initialRouteName
          ) || screens[0];
          
          if (activeScreen) {
            const Comp = activeScreen.props.component;
            return React.createElement(Comp, {
              navigation: {
                navigate: jest.fn(),
                replace: jest.fn(),
                goBack: jest.fn(),
                push: jest.fn(),
              },
              route: { params: {} }
            });
          }
          return null;
        },
        Screen: () => null,
      };
    },
  };
});
