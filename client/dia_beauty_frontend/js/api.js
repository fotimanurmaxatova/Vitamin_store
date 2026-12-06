const API_BASE_URL = window.DIA_API_BASE_URL || (["localhost","127.0.0.1"].includes(location.hostname) ? "http://localhost:3000/api" : "/api");
async function apiGet(path){const r=await fetch(API_BASE_URL+path,{headers:{Accept:"application/json"}});if(!r.ok)throw new Error("API "+r.status);return r.json()}
async function getProducts(){const r=await apiGet("/products?limit=100&page=1");return r.data||r.products||[]}
async function getCategories(){const r=await apiGet("/categories");return r.data||r.categories||[]}