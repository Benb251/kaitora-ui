export const ayameColors = ['', '#292033', '#694334', '#AA3E3C', '#DC854E', '#F6D58F', '#FFF4D9', '#8EBFB4', '#297978', '#486CB1', '#884781', '#D37692', '#C78378'];

export function ayameShade(color: string): number {
  return ayameColors.findIndex(shade => shade.toLowerCase() === color.toLowerCase());
}
