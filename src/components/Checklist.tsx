import { useState } from 'react';
import type { CheckItem } from '../types';
import './Checklist.css';

interface ChecklistProps {
  items: CheckItem[];
  onChange: (items: CheckItem[]) => void;
}

export default function Checklist({ items, onChange }: ChecklistProps) {
  
  const handleToggle = (id: string, newStatus: boolean) => {
    // Deep clone items
    const newItems = JSON.parse(JSON.stringify(items));
    
    // Recursive function to update specific item and its children
    const updateRecursively = (list: CheckItem[]): boolean => {
      let changed = false;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.id === id) {
          item.completed = newStatus;
          if (item.children) {
            setAllChildren(item.children, newStatus);
          }
          changed = true;
          break;
        } else if (item.children) {
          if (updateRecursively(item.children)) {
            changed = true;
            break;
          }
        }
      }
      return changed;
    };
    
    const setAllChildren = (children: CheckItem[], status: boolean) => {
      children.forEach(child => {
        child.completed = status;
        if (child.children) {
          setAllChildren(child.children, status);
        }
      });
    };
    
    // After specific update, we must re-evaluate all parents to see if they are completed
    const reEvaluateParents = (list: CheckItem[]): boolean => {
      let allCompleted = true;
      list.forEach(item => {
        if (item.children && item.children.length > 0) {
          item.completed = reEvaluateParents(item.children);
        }
        if (!item.completed) {
          allCompleted = false;
        }
      });
      return list.length > 0 ? allCompleted : false;
    };

    updateRecursively(newItems);
    reEvaluateParents(newItems);
    onChange(newItems);
  };

  return (
    <div className="checklist-container">
      {items.map((item) => (
        <ChecklistItemNode key={item.id} item={item} onToggle={handleToggle} />
      ))}
    </div>
  );
}

interface ChecklistItemNodeProps {
  item: CheckItem;
  onToggle: (id: string, status: boolean) => void;
}

function ChecklistItemNode({ item, onToggle }: ChecklistItemNodeProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const hasChildren = item.children && item.children.length > 0;
  
  const handleToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    onToggle(item.id, e.target.checked);
  };

  const getLevelClass = () => {
    if (item.level === 0) return 'module-node';
    if (item.level === 1) return 'topic-node';
    return 'subtopic-node';
  };

  return (
    <div className={`node-wrapper ${getLevelClass()} ${item.completed ? 'completed' : ''}`}>
      <div className={`node-content glass-panel ${item.completed ? 'node-completed' : ''}`}>
        {hasChildren && (
          <button 
            className={`expand-btn ${isExpanded ? 'expanded' : ''}`}
            onClick={() => setIsExpanded(!isExpanded)}
            aria-label="Toggle collapse"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        )}
        
        {!hasChildren && <div className="spacer-btn"></div>}

        <label className="checkbox-container">
          <input 
            type="checkbox" 
            checked={item.completed} 
            onChange={handleToggle} 
          />
          <span className="checkmark">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </span>
        </label>
        
        <span className="node-title">{item.title}</span>
      </div>

      {hasChildren && isExpanded && (
        <div className="children-container animate-fade-in">
          <div className="children-line"></div>
          <div className="children-list">
            {item.children!.map((child) => (
              <ChecklistItemNode key={child.id} item={child} onToggle={onToggle} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
