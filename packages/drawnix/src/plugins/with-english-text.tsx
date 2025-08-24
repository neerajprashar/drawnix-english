import { PlaitBoard, PlaitElement, PlaitNode } from '@plait/core';
import { PlaitDrawElement, DrawTransforms } from '@plait/draw';

// Map of Chinese characters to English translations
const CHINESE_TO_ENGLISH_MAP: Record<string, string> = {
  '文本': 'Text',
  '输入文本': 'Enter text',
  '请输入文本': 'Please enter text',
  '文字': 'Text',
  '双击输入文本': 'Double click to enter text',
  '单击输入文本': 'Click to enter text',
  '编辑文本': 'Edit text',
  '添加文本': 'Add text',
  '新建文本': 'New text',
  '文本内容': 'Text content',
  '请输入': 'Please enter',
  '输入': 'Enter',
  '点击输入': 'Click to enter',
  '文本框': 'Text box',
};

// Function to replace Chinese text with English
const replaceChineseWithEnglish = (text: string): string => {
  let result = text;
  
  // Replace known Chinese phrases
  for (const [chinese, english] of Object.entries(CHINESE_TO_ENGLISH_MAP)) {
    result = result.replace(new RegExp(chinese, 'g'), english);
  }
  
  // If the text still contains Chinese characters, replace with default English
  if (/[\u4e00-\u9fff]/.test(result)) {
    return 'Text';
  }
  
  return result;
};

// Function to recursively update text content in elements
const updateTextInElement = (element: any): any => {
  if (!element) return element;
  
  // Handle text objects with children
  if (element.text && typeof element.text === 'object' && element.text.children) {
    const updatedChildren = element.text.children.map((child: any) => {
      if (child.text && typeof child.text === 'string') {
        return {
          ...child,
          text: replaceChineseWithEnglish(child.text)
        };
      }
      return child;
    });
    
    element = {
      ...element,
      text: {
        ...element.text,
        children: updatedChildren
      }
    };
  }
  
  // Handle direct text property
  if (element.text && typeof element.text === 'string') {
    element = {
      ...element,
      text: replaceChineseWithEnglish(element.text)
    };
  }
  
  // Handle children recursively
  if (element.children && Array.isArray(element.children)) {
    element = {
      ...element,
      children: element.children.map(updateTextInElement)
    };
  }
  
  return element;
};

export const withEnglishText = (board: PlaitBoard) => {
  const { insertFragment, insertNode, apply } = board;
  
  // Override insertFragment to replace Chinese text
  board.insertFragment = (fragment: any, point?: any, operationType?: any) => {
    if (fragment && fragment.elements) {
      const updatedElements = fragment.elements.map(updateTextInElement);
      fragment = {
        ...fragment,
        elements: updatedElements
      };
    }
    return insertFragment(fragment, point, operationType);
  };
  
  // Override insertNode to replace Chinese text
  board.insertNode = (node: PlaitElement) => {
    const updatedNode = updateTextInElement(node);
    return insertNode(updatedNode);
  };
  
  // Override apply to catch all operations and fix Chinese text
  board.apply = (operation: any) => {
    // Check if it's an insert operation
    if (operation.type === 'insert_node' && operation.node) {
      operation.node = updateTextInElement(operation.node);
    }
    
    // Check if it's a set_node operation
    if (operation.type === 'set_node' && operation.newProperties) {
      operation.newProperties = updateTextInElement(operation.newProperties);
    }
    
    return apply(operation);
  };
  
  // Monitor changes to board children and fix any Chinese text
  const observer = new MutationObserver(() => {
    setTimeout(() => {
      // Check for any text elements with Chinese content and update them
      const textElements = board.children.filter((element: any) => 
        element.type === 'geometry' && 
        element.shape === 'text' &&
        element.text &&
        element.text.children
      );
      
      let hasChanges = false;
      textElements.forEach((element: any) => {
        element.text.children.forEach((child: any, index: number) => {
          if (child.text && typeof child.text === 'string' && /[\u4e00-\u9fff]/.test(child.text)) {
            const newText = replaceChineseWithEnglish(child.text);
            if (newText !== child.text) {
              child.text = newText;
              hasChanges = true;
            }
          }
        });
      });
      
      if (hasChanges) {
        // Trigger a re-render
        board.onChange();
      }
    }, 100);
  });
  
  // Start observing the board container for changes
  const boardContainer = board.container;
  if (boardContainer) {
    observer.observe(boardContainer, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }
  
  return board;
};
