import { StyleSheet, TextStyle, ViewStyle } from 'react-native';

export const BRAND = {
    primary: "#0d9488",   // teal
    muted:   "#f6f7fb",   // page background
    text:    "#111111",
    success: "#10b981",
    warning: "#f59e0b",
    danger:  "#ef4444",
  };
  

export const styles = StyleSheet.create({
  btnBase: {
    backgroundColor: BRAND.primary,
    padding: 12,
    borderRadius: 8,
  } as ViewStyle,
  btnText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '600',
  } as TextStyle,

  cardBase: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  } as ViewStyle,
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: BRAND.text,
  } as TextStyle,
  cardMeta: {
    fontSize: 12,
    color: '#4A5568',
  } as TextStyle,
});