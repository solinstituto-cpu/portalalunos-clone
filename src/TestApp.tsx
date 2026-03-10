// import React from 'react'; // Não necessário com React 17+

function TestApp() {
  console.log('TestApp rendering...');
  
  return (
    <div style={{ 
      color: 'black', 
      padding: '20px', 
      backgroundColor: 'white',
      minHeight: '100vh' 
    }}>
      <h1>Test App is Working!</h1>
      <p>If you see this, React is working correctly.</p>
    </div>
  );
}

export default TestApp;
