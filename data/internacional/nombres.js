// Nombres y apellidos de los jugadores de afuera, por lengua (ver `lengua` en data/internacional/paises.js).
// Son combinaciones al azar de nombres comunes: ningún jugador real (regla del proyecto).

export const NOMBRES_POR_LENGUA = {
  chino: {
    m: ['Wei', 'Hao', 'Jun', 'Yang', 'Chen', 'Kai', 'Jie', 'Ming', 'Feng', 'Bo', 'Tao', 'Rui', 'Xin', 'Yu', 'Peng'],
    f: ['Mei', 'Xia', 'Yan', 'Hui', 'Ling', 'Jing', 'Qian', 'Na', 'Fang', 'Ying', 'Xue', 'Lan', 'Yue', 'Ting', 'Rong'],
    apellidos: ['Wang', 'Li', 'Zhang', 'Liu', 'Chen', 'Yang', 'Huang', 'Zhao', 'Wu', 'Zhou', 'Xu', 'Sun', 'Hu', 'Zhu', 'Gao', 'He', 'Guo', 'Luo', 'Tang', 'Han'],
  },
  japones: {
    m: ['Haruto', 'Sota', 'Yuto', 'Ren', 'Kenta', 'Daiki', 'Riku', 'Takumi', 'Shota', 'Kaito', 'Ryo', 'Yuki', 'Hiroki', 'Naoki'],
    f: ['Yui', 'Hina', 'Aoi', 'Sakura', 'Rin', 'Mio', 'Nanami', 'Ayaka', 'Haruka', 'Kaho', 'Saki', 'Yuna', 'Misaki', 'Riko'],
    apellidos: ['Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Watanabe', 'Ito', 'Yamamoto', 'Nakamura', 'Kobayashi', 'Kato', 'Yoshida', 'Yamada', 'Sasaki', 'Matsumoto', 'Inoue', 'Kimura'],
  },
  coreano: {
    m: ['Min-jun', 'Seo-jun', 'Do-yun', 'Ji-ho', 'Hyun-woo', 'Jun-seo', 'Ye-jun', 'Sung-min', 'Tae-yang', 'Woo-jin'],
    f: ['Seo-yeon', 'Ji-woo', 'Ha-eun', 'Min-seo', 'Su-ah', 'Ye-eun', 'Ji-min', 'Da-eun', 'Yu-na', 'So-yeon'],
    apellidos: ['Kim', 'Lee', 'Park', 'Choi', 'Jung', 'Kang', 'Cho', 'Yoon', 'Jang', 'Lim', 'Han', 'Oh', 'Seo', 'Shin'],
  },
  indio: {
    m: ['Arjun', 'Rohan', 'Vikram', 'Aditya', 'Karan', 'Rahul', 'Siddharth', 'Nikhil', 'Varun', 'Anil'],
    f: ['Priya', 'Ananya', 'Diya', 'Kavya', 'Isha', 'Meera', 'Riya', 'Sneha', 'Pooja', 'Aditi'],
    apellidos: ['Sharma', 'Patel', 'Reddy', 'Kumar', 'Singh', 'Iyer', 'Nair', 'Das', 'Mehta', 'Rao', 'Ghosh', 'Joshi'],
  },
  persa: {
    m: ['Amir', 'Reza', 'Ali', 'Hossein', 'Mehdi', 'Navid', 'Saeed', 'Kian'],
    f: ['Sara', 'Neda', 'Leila', 'Maryam', 'Shirin', 'Parisa', 'Yasmin', 'Nazanin'],
    apellidos: ['Ahmadi', 'Hosseini', 'Karimi', 'Rahimi', 'Moradi', 'Jafari', 'Sadeghi', 'Rezaei', 'Mohammadi', 'Kazemi'],
  },
  tai: {
    m: ['Somchai', 'Anan', 'Kittisak', 'Niran', 'Prasert', 'Thanawat', 'Chaiwat', 'Wichai'],
    f: ['Suda', 'Malee', 'Pimchanok', 'Nattaya', 'Kanya', 'Siriporn', 'Ratana', 'Wanida'],
    apellidos: ['Saetang', 'Wongsa', 'Chaiyaporn', 'Srisuk', 'Boonmee', 'Thongchai', 'Rattanakorn', 'Kaewmanee'],
  },
  aleman: {
    m: ['Lukas', 'Jonas', 'Felix', 'Leon', 'Maximilian', 'Paul', 'Niklas', 'Tobias', 'Florian', 'Moritz', 'Jan', 'Stefan'],
    f: ['Lena', 'Hannah', 'Anna', 'Laura', 'Lea', 'Sophie', 'Marie', 'Julia', 'Katharina', 'Nina', 'Sarah', 'Franziska'],
    apellidos: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Schulz', 'Hoffmann', 'Koch', 'Richter', 'Wolf', 'Neumann', 'Braun'],
  },
  frances: {
    m: ['Lucas', 'Hugo', 'Louis', 'Gabriel', 'Arthur', 'Théo', 'Nathan', 'Jules', 'Mathis', 'Enzo', 'Baptiste', 'Quentin'],
    f: ['Emma', 'Chloé', 'Léa', 'Manon', 'Camille', 'Inès', 'Jade', 'Louise', 'Clara', 'Océane', 'Margaux', 'Pauline'],
    apellidos: ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garnier'],
  },
  nordico: {
    m: ['Erik', 'Oscar', 'William', 'Lars', 'Anton', 'Viktor', 'Emil', 'Magnus', 'Gustav', 'Nils', 'Mads', 'Henrik'],
    f: ['Ebba', 'Freja', 'Ida', 'Maja', 'Elin', 'Astrid', 'Linnea', 'Sofie', 'Karin', 'Signe'],
    apellidos: ['Andersson', 'Johansson', 'Karlsson', 'Nilsson', 'Eriksson', 'Larsson', 'Olsen', 'Hansen', 'Jensen', 'Lindqvist', 'Berg', 'Holm', 'Nielsen'],
  },
  ingles: {
    m: ['James', 'Liam', 'Noah', 'Ethan', 'Jack', 'Ryan', 'Oliver', 'Daniel', 'Kevin', 'Tyler', 'Connor', 'Samuel', 'Nathan', 'Owen'],
    f: ['Emily', 'Olivia', 'Grace', 'Chloe', 'Hannah', 'Lily', 'Amy', 'Rachel', 'Megan', 'Abigail', 'Jessica', 'Sophie', 'Ella'],
    apellidos: ['Smith', 'Johnson', 'Brown', 'Taylor', 'Wilson', 'Davies', 'Evans', 'Walker', 'Wright', 'Thompson', 'White', 'Hall', 'Clarke', 'Young', 'Mitchell', 'Bennett'],
  },
  portugues: {
    m: ['João', 'Pedro', 'Gabriel', 'Lucas', 'Rafael', 'Thiago', 'Gustavo', 'Felipe', 'Rodrigo', 'Diogo', 'Vinícius', 'Caio', 'Henrique', 'Tiago'],
    f: ['Ana', 'Beatriz', 'Mariana', 'Larissa', 'Camila', 'Juliana', 'Letícia', 'Inês', 'Carolina', 'Gabriela', 'Bruna', 'Rita', 'Vitória'],
    apellidos: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Pereira', 'Costa', 'Ferreira', 'Almeida', 'Carvalho', 'Ribeiro', 'Lima', 'Araújo', 'Rocha', 'Barbosa', 'Moreira', 'Teixeira'],
  },
  hispano: {
    m: ['Juan', 'Carlos', 'Luis', 'Andrés', 'Diego', 'Sebastián', 'Miguel', 'José', 'Alejandro', 'Daniel', 'Felipe', 'Ricardo', 'Manuel', 'Javier', 'Emilio', 'Óscar'],
    f: ['María', 'Ana', 'Daniela', 'Gabriela', 'Paola', 'Andrea', 'Natalia', 'Valeria', 'Fernanda', 'Mariana', 'Carla', 'Isabel', 'Adriana', 'Lorena', 'Elena'],
    apellidos: ['García', 'Hernández', 'López', 'Martínez', 'González', 'Pérez', 'Sánchez', 'Ramírez', 'Torres', 'Flores', 'Rivera', 'Vargas', 'Castillo', 'Mendoza', 'Reyes', 'Cruz', 'Morales', 'Ortega', 'Guerrero', 'Salazar'],
  },
  eslavo: {
    m: ['Luka', 'Marko', 'Jakub', 'Tomasz', 'Pavel', 'Andrej', 'Filip', 'Matej', 'Dmytro', 'Nikola', 'Mateusz', 'Ivan'],
    f: ['Ana', 'Katarina', 'Zuzana', 'Magdalena', 'Petra', 'Natalia', 'Olena', 'Tereza', 'Maja', 'Agnieszka', 'Nina', 'Lucija'],
    apellidos: ['Novak', 'Horvat', 'Kovač', 'Nowak', 'Kowalski', 'Dvořák', 'Kralj', 'Marić', 'Popović', 'Wiśniewski', 'Shevchenko', 'Kos', 'Zajac', 'Petrović'],
  },
  rumano: {
    m: ['Andrei', 'Alexandru', 'Mihai', 'Ionuț', 'Cristian', 'Vlad', 'Răzvan', 'Bogdan'],
    f: ['Elena', 'Ioana', 'Andreea', 'Bianca', 'Cristina', 'Adina', 'Alexandra', 'Daniela', 'Irina'],
    apellidos: ['Popescu', 'Ionescu', 'Popa', 'Stan', 'Dumitru', 'Constantin', 'Munteanu', 'Stoica', 'Marin', 'Tudor'],
  },
  hungaro: {
    m: ['Bence', 'Máté', 'Dániel', 'Ádám', 'Gergő', 'Levente', 'Balázs', 'Péter'],
    f: ['Anna', 'Réka', 'Dóra', 'Eszter', 'Zsófia', 'Petra', 'Fanni', 'Lili'],
    apellidos: ['Nagy', 'Kovács', 'Tóth', 'Szabó', 'Horváth', 'Varga', 'Kiss', 'Molnár', 'Németh', 'Farkas'],
  },
  italiano: {
    m: ['Marco', 'Luca', 'Matteo', 'Andrea', 'Davide', 'Simone', 'Federico', 'Alessandro'],
    f: ['Giulia', 'Chiara', 'Francesca', 'Sara', 'Martina', 'Alessia', 'Elisa', 'Giorgia'],
    apellidos: ['Rossi', 'Russo', 'Ferrari', 'Esposito', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Greco', 'Bruno'],
  },
  arabe: {
    m: ['Omar', 'Ahmed', 'Youssef', 'Karim', 'Mahmoud', 'Mostafa', 'Khaled', 'Hassan', 'Amr', 'Tarek'],
    f: ['Nour', 'Mariam', 'Farida', 'Salma', 'Yasmin', 'Hana', 'Dina', 'Rana', 'Laila', 'Aya'],
    apellidos: ['Hassan', 'Ibrahim', 'Mahmoud', 'Mostafa', 'Abdelaziz', 'Saleh', 'Farouk', 'Fathy', 'Gaber', 'Kamal', 'Nasser', 'Zaki'],
  },
  nigeriano: {
    m: ['Chinedu', 'Emeka', 'Tunde', 'Olumide', 'Babatunde', 'Ifeanyi', 'Segun', 'Kunle'],
    f: ['Ngozi', 'Funmi', 'Chiamaka', 'Adaeze', 'Bisola', 'Kemi', 'Amara', 'Tolu'],
    apellidos: ['Okafor', 'Adeyemi', 'Okonkwo', 'Balogun', 'Eze', 'Adebayo', 'Nwosu', 'Ogunleye', 'Afolabi', 'Chukwu'],
  },
};
