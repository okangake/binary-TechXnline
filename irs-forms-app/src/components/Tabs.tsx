import React from 'react';

interface TabsProps {
  tabs: string[];
  activeTab: number;
  onTabChange: (index: number) => void;
}

const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, onTabChange }) => {
  return (
    <div className="tabs">
      {tabs.map((tab, i) => (
        <button
          key={tab}
          className={`tab-button ${i === activeTab ? 'active' : ''}`}
          onClick={() => onTabChange(i)}
          type="button"
        >
          {tab}
        </button>
      ))}
    </div>
  );
};

export default Tabs;
