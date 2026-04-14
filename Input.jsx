import React from 'react';

const Input = (props) => {
  return (
    <input 
      {...props} 
      style={{
        borderRadius: '20px',
        // Add any other styles you need
      }}
    />
  );
};

export default Input;