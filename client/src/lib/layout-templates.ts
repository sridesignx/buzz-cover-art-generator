export interface LayoutPosition {
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
  textAlign: 'left' | 'center' | 'right';
  maxWidth: string;
}

export interface LayoutTemplate {
  id: string;
  name: string;
  title: LayoutPosition;
  dateTime: LayoutPosition;
  venue: LayoutPosition;
}

export const layoutTemplates: Record<string, LayoutTemplate> = {
  topLeft: {
    id: 'topLeft',
    name: 'Top Left',
    title: {
      top: '7%',
      left: '7%',
      textAlign: 'left',
      maxWidth: '86%',
    },
    dateTime: {
      top: 'auto', // Will be positioned dynamically below title
      left: '7%',
      textAlign: 'left',
      maxWidth: '86%',
    },
    venue: {
      bottom: '7%',
      left: '7%',
      textAlign: 'left',
      maxWidth: '70%',
    },
  },
  topRight: {
    id: 'topRight',
    name: 'Top Right',
    title: {
      top: '7%',
      right: '7%',
      textAlign: 'right',
      maxWidth: '86%',
    },
    dateTime: {
      top: 'auto',
      right: '7%',
      textAlign: 'right',
      maxWidth: '86%',
    },
    venue: {
      bottom: '7%',
      right: '7%',
      textAlign: 'right',
      maxWidth: '70%',
    },
  },
  bottomLeft: {
    id: 'bottomLeft',
    name: 'Bottom Left',
    title: {
      bottom: '20%',
      left: '7%',
      textAlign: 'left',
      maxWidth: '86%',
    },
    dateTime: {
      bottom: '14%',
      left: '7%',
      textAlign: 'left',
      maxWidth: '86%',
    },
    venue: {
      bottom: '7%',
      left: '7%',
      textAlign: 'left',
      maxWidth: '70%',
    },
  },
  bottomRight: {
    id: 'bottomRight',
    name: 'Bottom Right',
    title: {
      bottom: '20%',
      right: '7%',
      textAlign: 'right',
      maxWidth: '86%',
    },
    dateTime: {
      bottom: '14%',
      right: '7%',
      textAlign: 'right',
      maxWidth: '86%',
    },
    venue: {
      bottom: '7%',
      right: '7%',
      textAlign: 'right',
      maxWidth: '70%',
    },
  },
  centered: {
    id: 'centered',
    name: 'Centered',
    title: {
      top: '35%',
      left: '7%',
      right: '7%',
      textAlign: 'center',
      maxWidth: '86%',
    },
    dateTime: {
      top: 'auto',
      left: '7%',
      right: '7%',
      textAlign: 'center',
      maxWidth: '86%',
    },
    venue: {
      bottom: '7%',
      left: '7%',
      right: '7%',
      textAlign: 'center',
      maxWidth: '86%',
    },
  },
  diagonal: {
    id: 'diagonal',
    name: 'Diagonal',
    title: {
      top: '7%',
      left: '7%',
      textAlign: 'left',
      maxWidth: '70%',
    },
    dateTime: {
      top: 'auto',
      left: '7%',
      textAlign: 'left',
      maxWidth: '70%',
    },
    venue: {
      bottom: '7%',
      right: '7%',
      textAlign: 'right',
      maxWidth: '70%',
    },
  },
};

export const layoutTemplatesList = Object.values(layoutTemplates);
export type LayoutTemplateId = keyof typeof layoutTemplates;
