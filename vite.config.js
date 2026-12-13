import { defineConfig } from 'vite';

export default defineConfig({
  server: { host:'0.0.0.0', allowedHosts:true },
  preview: { host:'0.0.0.0', allowedHosts:true },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name:'three-core', test:/node_modules[\\/]three[\\/]build[\\/]three\.core\.js/, priority:3 },
            { name:'three-renderer', test:/node_modules[\\/]three[\\/]build[\\/]three\.module\.js/, priority:2 },
            { name:'three-addons', test:/node_modules[\\/]three[\\/]examples/, priority:1 },
          ],
        },
      },
    },
  },
});
